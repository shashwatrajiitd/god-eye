"""OpenAQ connector for air quality data."""

import time
from ..connector_base import ConnectorBase
from ..canonical import CanonicalFeature, CanonicalGeometry


class OpenAQConnector(ConnectorBase):
    source_id = "openaq"
    output_topic = "raw.aqi.sensors"
    poll_interval_seconds = 900.0  # 15 minutes

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.endpoint = "https://api.openaq.org/v2/latest"

    async def fetch(self) -> list[dict]:
        await self._ensure_http()
        assert self._http is not None
        resp = await self._http.get(
            self.endpoint,
            params={"limit": 1000, "sort": "desc", "order_by": "lastUpdated"},
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("results", [])

    def normalize(self, raw: dict) -> CanonicalFeature:
        coords = raw.get("coordinates", {})
        lon = coords.get("longitude", 0)
        lat = coords.get("latitude", 0)

        if lon == 0 and lat == 0:
            raise ValueError("No coordinates")

        measurements = raw.get("measurements", [])
        props: dict = {
            "_source": "openaq",
            "_layer": "aqi",
            "_ts": int(time.time() * 1000),
            "_ttl": 3600,
            "location": raw.get("location", ""),
            "city": raw.get("city", ""),
            "country": raw.get("country", ""),
            "entity_id": str(raw.get("location", "")),
        }

        for m in measurements:
            param = m.get("parameter", "unknown")
            props[f"{param}_value"] = m.get("value", 0)
            props[f"{param}_unit"] = m.get("unit", "")

        return CanonicalFeature(
            type="Feature",
            geometry=CanonicalGeometry(type="Point", coordinates=[lon, lat]),
            properties=props,
        )
