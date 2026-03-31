"""GDACS disaster alerts connector."""

import time
import feedparser
from ..connector_base import ConnectorBase
from ..canonical import CanonicalFeature, CanonicalGeometry


class GDACSConnector(ConnectorBase):
    source_id = "gdacs"
    output_topic = "raw.disasters.events"
    poll_interval_seconds = 300.0  # 5 minutes

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.endpoint = "https://www.gdacs.org/xml/rss.xml"

    async def fetch(self) -> list[dict]:
        await self._ensure_http()
        assert self._http is not None
        resp = await self._http.get(self.endpoint)
        resp.raise_for_status()
        feed = feedparser.parse(resp.text)
        return feed.entries

    def normalize(self, raw: dict) -> CanonicalFeature:
        # GDACS RSS feed entries have geo_lat and geo_long
        lat = float(raw.get("geo_lat", raw.get("where", {}).get("coordinates", [0, 0])[0] if isinstance(raw.get("where"), dict) else 0))
        lon = float(raw.get("geo_long", 0))

        if lat == 0 and lon == 0:
            # Try georss namespace
            point = raw.get("georss_point", "")
            if point:
                parts = point.split()
                if len(parts) == 2:
                    lat, lon = float(parts[0]), float(parts[1])

        if lat == 0 and lon == 0:
            raise ValueError("No coordinates in GDACS entry")

        return CanonicalFeature(
            type="Feature",
            geometry=CanonicalGeometry(type="Point", coordinates=[lon, lat]),
            properties={
                "_source": "gdacs",
                "_layer": "disasters",
                "_ts": int(time.time() * 1000),
                "_ttl": 86400,
                "title": raw.get("title", ""),
                "event_type": raw.get("gdacs_eventtype", "unknown"),
                "severity": raw.get("gdacs_severity", {}).get("value", "unknown") if isinstance(raw.get("gdacs_severity"), dict) else str(raw.get("gdacs_severity", "unknown")),
                "country": raw.get("gdacs_country", ""),
                "description": raw.get("summary", "")[:500],
                "link": raw.get("link", ""),
                "entity_id": raw.get("id", raw.get("link", "")),
            },
        )
