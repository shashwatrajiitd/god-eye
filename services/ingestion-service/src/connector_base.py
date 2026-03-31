"""Base connector class following TRD section 6.1 Connector Protocol."""

import asyncio
import json
import time
from abc import ABC, abstractmethod

import httpx
import structlog
from aiokafka import AIOKafkaProducer

from .canonical import CanonicalFeature

logger = structlog.get_logger()


class ConnectorBase(ABC):
    source_id: str
    output_topic: str
    poll_interval_seconds: float

    def __init__(
        self,
        kafka_brokers: str = "localhost:9092",
        poll_interval: float | None = None,
    ):
        self.kafka_brokers = kafka_brokers
        if poll_interval is not None:
            self.poll_interval_seconds = poll_interval
        self._producer: AIOKafkaProducer | None = None
        self._http: httpx.AsyncClient | None = None
        self._running = False
        self._backoff = 1.0
        self._max_backoff = 60.0

    @abstractmethod
    async def fetch(self) -> list[dict]:
        """Fetch raw data from upstream source. Returns list of raw records."""
        ...

    @abstractmethod
    def normalize(self, raw: dict) -> CanonicalFeature:
        """Transform a raw record into the canonical GeoJSON envelope."""
        ...

    async def _ensure_producer(self):
        if self._producer is None:
            self._producer = AIOKafkaProducer(
                bootstrap_servers=self.kafka_brokers,
                value_serializer=lambda v: json.dumps(v).encode("utf-8"),
                compression_type="gzip",
            )
            await self._producer.start()

    async def _ensure_http(self):
        if self._http is None:
            self._http = httpx.AsyncClient(
                timeout=30.0,
                headers={"User-Agent": f"PigeonsEye/{self.source_id}"},
            )

    async def _produce(self, features: list[CanonicalFeature]):
        await self._ensure_producer()
        assert self._producer is not None
        for feature in features:
            await self._producer.send_and_wait(
                self.output_topic,
                value=feature.to_kafka_value(),
            )

    async def _poll_once(self):
        await self._ensure_http()
        try:
            raw_records = await self.fetch()
            if not raw_records:
                logger.info("no_records", source=self.source_id)
                return

            features = []
            for raw in raw_records:
                try:
                    feature = self.normalize(raw)
                    features.append(feature)
                except Exception as e:
                    logger.warning("normalize_error", source=self.source_id, error=str(e))

            if features:
                await self._produce(features)
                logger.info(
                    "produced",
                    source=self.source_id,
                    topic=self.output_topic,
                    count=len(features),
                )

            self._backoff = 1.0  # Reset backoff on success
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429:
                logger.warning("rate_limited", source=self.source_id, backoff=self._backoff)
                await asyncio.sleep(self._backoff)
                self._backoff = min(self._backoff * 2, self._max_backoff)
            else:
                logger.error("http_error", source=self.source_id, status=e.response.status_code)
                await asyncio.sleep(self._backoff)
                self._backoff = min(self._backoff * 2, self._max_backoff)
        except Exception as e:
            logger.error("fetch_error", source=self.source_id, error=str(e))
            await asyncio.sleep(self._backoff)
            self._backoff = min(self._backoff * 2, self._max_backoff)

    async def run(self):
        """Main polling loop with error recovery."""
        self._running = True
        logger.info("connector_start", source=self.source_id, topic=self.output_topic, interval=self.poll_interval_seconds)

        try:
            while self._running:
                await self._poll_once()
                await asyncio.sleep(self.poll_interval_seconds)
        finally:
            if self._producer:
                await self._producer.stop()
            if self._http:
                await self._http.aclose()
            logger.info("connector_stop", source=self.source_id)

    def stop(self):
        self._running = False
