"""USGS Earthquake Hazards connector."""

import time
from ..connector_base import ConnectorBase
from ..canonical import CanonicalFeature, CanonicalGeometry


class USGSEarthquakeConnector(ConnectorBase):
    source_id = "usgs"
    output_topic = "raw.earthquakes.events"
    poll_interval_seconds = 60.0

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.endpoint = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"

    async def fetch(self) -> list[dict]:
        await self._ensure_http()
        assert self._http is not None
        resp = await self._http.get(self.endpoint)
        resp.raise_for_status()
        data = resp.json()
        return data.get("features", [])

    def normalize(self, raw: dict) -> CanonicalFeature:
        coords = raw["geometry"]["coordinates"]
        props = raw["properties"]

        return CanonicalFeature(
            type="Feature",
            geometry=CanonicalGeometry(type="Point", coordinates=coords[:2]),
            properties={
                "_source": "usgs",
                "_layer": "earthquakes",
                "_ts": props.get("time", int(time.time() * 1000)),
                "_ttl": 86400,
                "magnitude": props.get("mag", 0),
                "depth_km": coords[2] if len(coords) > 2 else 0,
                "place": props.get("place", ""),
                "type": props.get("type", ""),
                "status": props.get("status", ""),
                "tsunami": props.get("tsunami", 0),
                "sig": props.get("sig", 0),
                "url": props.get("url", ""),
                "entity_id": raw.get("id", ""),
            },
        )
