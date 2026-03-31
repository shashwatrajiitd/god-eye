"""Open-Meteo weather forecast connector."""

import time
from ..connector_base import ConnectorBase
from ..canonical import CanonicalFeature, CanonicalGeometry


class OpenMeteoConnector(ConnectorBase):
    source_id = "open_meteo"
    output_topic = "raw.weather.forecast"
    poll_interval_seconds = 900.0  # 15 minutes

    # Grid of major cities for weather data
    GRID_POINTS = [
        (40.71, -74.01, "New York"), (51.51, -0.13, "London"),
        (48.86, 2.35, "Paris"), (35.68, 139.69, "Tokyo"),
        (28.61, 77.21, "New Delhi"), (-33.87, 151.21, "Sydney"),
        (55.76, 37.62, "Moscow"), (-23.55, -46.63, "São Paulo"),
        (30.04, 31.24, "Cairo"), (39.90, 116.40, "Beijing"),
        (37.57, 126.98, "Seoul"), (1.35, 103.82, "Singapore"),
        (19.43, -99.13, "Mexico City"), (41.01, 28.98, "Istanbul"),
        (-1.29, 36.82, "Nairobi"), (34.05, -118.24, "Los Angeles"),
        (52.52, 13.40, "Berlin"), (25.20, 55.27, "Dubai"),
        (-34.60, -58.38, "Buenos Aires"), (13.76, 100.50, "Bangkok"),
    ]

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.endpoint = "https://api.open-meteo.com/v1/forecast"

    async def fetch(self) -> list[dict]:
        await self._ensure_http()
        assert self._http is not None

        lats = ",".join(str(p[0]) for p in self.GRID_POINTS)
        lons = ",".join(str(p[1]) for p in self.GRID_POINTS)

        resp = await self._http.get(
            self.endpoint,
            params={
                "latitude": lats,
                "longitude": lons,
                "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code",
                "timezone": "auto",
            },
        )
        resp.raise_for_status()
        data = resp.json()

        # Response is a list when multiple coordinates
        if isinstance(data, list):
            results = []
            for i, item in enumerate(data):
                item["_city"] = self.GRID_POINTS[i][2]
                results.append(item)
            return results
        else:
            data["_city"] = self.GRID_POINTS[0][2]
            return [data]

    def normalize(self, raw: dict) -> CanonicalFeature:
        lat = raw.get("latitude", 0)
        lon = raw.get("longitude", 0)
        current = raw.get("current", {})

        return CanonicalFeature(
            type="Feature",
            geometry=CanonicalGeometry(type="Point", coordinates=[lon, lat]),
            properties={
                "_source": "open_meteo",
                "_layer": "weather",
                "_ts": int(time.time() * 1000),
                "_ttl": 900,
                "city": raw.get("_city", ""),
                "temperature_c": current.get("temperature_2m", 0),
                "humidity_pct": current.get("relative_humidity_2m", 0),
                "wind_speed_kmh": current.get("wind_speed_10m", 0),
                "precipitation_mm": current.get("precipitation", 0),
                "weather_code": current.get("weather_code", 0),
                "entity_id": f"{lat}_{lon}",
            },
        )
