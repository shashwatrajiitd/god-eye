"""NASA FIRMS active fire connector."""

import csv
import io
import time
from ..connector_base import ConnectorBase
from ..canonical import CanonicalFeature, CanonicalGeometry


class NASAFIRMSConnector(ConnectorBase):
    source_id = "nasa_firms"
    output_topic = "raw.fires.active"
    poll_interval_seconds = 3600.0  # 1 hour

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # FIRMS CSV feed for VIIRS active fire data (last 24h, global)
        self.endpoint = "https://firms.modaps.eosdis.nasa.gov/data/active_fire/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_Global_24h.csv"

    async def fetch(self) -> list[dict]:
        await self._ensure_http()
        assert self._http is not None
        resp = await self._http.get(self.endpoint, timeout=60.0)
        resp.raise_for_status()
        reader = csv.DictReader(io.StringIO(resp.text))
        return list(reader)

    def normalize(self, raw: dict) -> CanonicalFeature:
        lat = float(raw.get("latitude", 0))
        lon = float(raw.get("longitude", 0))

        if lat == 0 and lon == 0:
            raise ValueError("No coordinates")

        return CanonicalFeature(
            type="Feature",
            geometry=CanonicalGeometry(type="Point", coordinates=[lon, lat]),
            properties={
                "_source": "nasa_firms",
                "_layer": "fires",
                "_ts": int(time.time() * 1000),
                "_ttl": 86400,
                "brightness": float(raw.get("bright_ti4", 0)),
                "confidence": raw.get("confidence", ""),
                "frp": float(raw.get("frp", 0)),
                "acq_date": raw.get("acq_date", ""),
                "acq_time": raw.get("acq_time", ""),
                "daynight": raw.get("daynight", ""),
                "entity_id": f"{lat}_{lon}_{raw.get('acq_date', '')}",
            },
        )
