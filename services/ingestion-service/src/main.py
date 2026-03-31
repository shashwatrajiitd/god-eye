"""Ingestion service entrypoint -- runs a single connector by name."""

import argparse
import asyncio
import os
import signal
import sys

import structlog

from .connectors import CONNECTORS

structlog.configure(
    processors=[
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.dev.ConsoleRenderer(),
    ],
    wrapper_class=structlog.make_filtering_bound_logger(
        int(os.getenv("LOG_LEVEL", "20"))  # 20 = INFO
    ),
)

logger = structlog.get_logger()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Pigeon's Eye Ingestion Connector")
    parser.add_argument(
        "connector",
        choices=list(CONNECTORS.keys()),
        help="Which connector to run",
    )
    parser.add_argument(
        "--kafka-brokers",
        default=os.getenv("KAFKA_BROKERS", "localhost:9092"),
        help="Kafka bootstrap servers",
    )
    parser.add_argument(
        "--poll-interval",
        type=float,
        default=None,
        help="Override default poll interval (seconds)",
    )
    return parser.parse_args()


async def main():
    args = parse_args()

    connector_cls = CONNECTORS[args.connector]
    connector = connector_cls(
        kafka_brokers=args.kafka_brokers,
        poll_interval=args.poll_interval,
    )

    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, connector.stop)

    logger.info(
        "starting_connector",
        connector=args.connector,
        kafka=args.kafka_brokers,
    )

    await connector.run()


if __name__ == "__main__":
    asyncio.run(main())
