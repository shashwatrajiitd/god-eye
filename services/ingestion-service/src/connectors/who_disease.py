"""WHO Disease Outbreak News connector."""

import time
import feedparser
from ..connector_base import ConnectorBase
from ..canonical import CanonicalFeature, CanonicalGeometry

# Approximate centroids for countries mentioned in WHO DON reports
COUNTRY_COORDS: dict[str, tuple[float, float]] = {
    "afghanistan": (33.93, 67.71), "albania": (41.15, 20.17),
    "algeria": (28.03, 1.66), "angola": (-11.20, 17.87),
    "argentina": (-38.42, -63.62), "australia": (-25.27, 133.78),
    "bangladesh": (23.68, 90.36), "brazil": (-14.24, -51.93),
    "burkina faso": (12.24, -1.56), "burundi": (-3.37, 29.92),
    "cameroon": (7.37, 12.35), "canada": (56.13, -106.35),
    "chad": (15.45, 18.73), "china": (35.86, 104.20),
    "colombia": (4.57, -74.30), "congo": (-4.04, 21.76),
    "democratic republic of the congo": (-4.04, 21.76),
    "drc": (-4.04, 21.76),
    "egypt": (26.82, 30.80), "ethiopia": (9.15, 40.49),
    "france": (46.23, 2.21), "germany": (51.17, 10.45),
    "ghana": (7.95, -1.02), "guinea": (9.95, -9.70),
    "haiti": (18.97, -72.29), "india": (20.59, 78.96),
    "indonesia": (-0.79, 113.92), "iran": (32.43, 53.69),
    "iraq": (33.22, 43.68), "italy": (41.87, 12.56),
    "japan": (36.20, 138.25), "kenya": (-0.02, 37.91),
    "lebanon": (33.85, 35.86), "liberia": (6.43, -9.43),
    "libya": (26.34, 17.23), "madagascar": (-18.77, 46.87),
    "malawi": (-13.25, 34.30), "mali": (17.57, -4.00),
    "mexico": (23.63, -102.55), "morocco": (31.79, -7.09),
    "mozambique": (-18.67, 35.53), "myanmar": (21.91, 95.96),
    "nepal": (28.39, 84.12), "niger": (17.61, 8.08),
    "nigeria": (9.08, 8.68), "pakistan": (30.38, 69.35),
    "peru": (-9.19, -75.02), "philippines": (12.88, 121.77),
    "russia": (61.52, 105.32), "rwanda": (-1.94, 29.87),
    "saudi arabia": (23.89, 45.08), "senegal": (14.50, -14.45),
    "sierra leone": (8.46, -11.78), "somalia": (5.15, 46.20),
    "south africa": (-30.56, 22.94), "south sudan": (6.88, 31.31),
    "spain": (40.46, -3.75), "sudan": (12.86, 30.22),
    "syria": (34.80, 38.99), "tanzania": (-6.37, 34.89),
    "thailand": (15.87, 100.99), "togo": (8.62, 1.21),
    "turkey": (38.96, 35.24), "uganda": (1.37, 32.29),
    "ukraine": (48.38, 31.17), "united kingdom": (55.38, -3.44),
    "united states": (37.09, -95.71), "venezuela": (6.42, -66.59),
    "vietnam": (14.06, 108.28), "yemen": (15.55, 48.52),
    "zambia": (-13.13, 27.85), "zimbabwe": (-19.02, 29.15),
}


class WHODiseaseConnector(ConnectorBase):
    source_id = "who_don"
    output_topic = "raw.disease.outbreaks"
    poll_interval_seconds = 86400.0  # 24 hours

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.endpoint = "https://www.who.int/feeds/entity/don/en/rss.xml"

    async def fetch(self) -> list[dict]:
        await self._ensure_http()
        assert self._http is not None
        resp = await self._http.get(self.endpoint, timeout=60.0)
        resp.raise_for_status()
        feed = feedparser.parse(resp.text)
        return feed.entries

    def _extract_country(self, title: str) -> tuple[str, float, float]:
        title_lower = title.lower()
        for country, (lat, lon) in COUNTRY_COORDS.items():
            if country in title_lower:
                return country.title(), lat, lon
        # Fallback: WHO HQ Geneva
        return "Unknown", 46.23, 6.14

    def normalize(self, raw: dict) -> CanonicalFeature:
        title = raw.get("title", "")
        country, lat, lon = self._extract_country(title)

        return CanonicalFeature(
            type="Feature",
            geometry=CanonicalGeometry(type="Point", coordinates=[lon, lat]),
            properties={
                "_source": "who_don",
                "_layer": "disease",
                "_ts": int(time.time() * 1000),
                "_ttl": 604800,  # 7 days
                "title": title,
                "country": country,
                "description": raw.get("summary", "")[:500],
                "link": raw.get("link", ""),
                "published": raw.get("published", ""),
                "entity_id": raw.get("id", raw.get("link", "")),
            },
        )
