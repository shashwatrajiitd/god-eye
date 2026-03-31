"""OpenSky Network connector for live flight tracking."""

import time
from ..connector_base import ConnectorBase
from ..canonical import CanonicalFeature, CanonicalGeometry


class OpenSkyConnector(ConnectorBase):
    source_id = "opensky"
    output_topic = "raw.flights.positions"
    poll_interval_seconds = 10.0

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.endpoint = "https://opensky-network.org/api/states/all"

    async def fetch(self) -> list[dict]:
        await self._ensure_http()
        assert self._http is not None
        resp = await self._http.get(self.endpoint)
        resp.raise_for_status()
        data = resp.json()
        return data.get("states", [])

    def normalize(self, raw: dict) -> CanonicalFeature:
        # OpenSky state vector: [icao24, callsign, origin_country, time_position,
        #   last_contact, longitude, latitude, baro_altitude, on_ground, velocity,
        #   true_track, vertical_rate, sensors, geo_altitude, squawk, spi, position_source]
        state = raw if isinstance(raw, list) else list(raw.values())

        lon = state[5]
        lat = state[6]
        if lon is None or lat is None:
            raise ValueError("No position data")

        return CanonicalFeature(
            type="Feature",
            geometry=CanonicalGeometry(type="Point", coordinates=[lon, lat]),
            properties={
                "_source": "opensky",
                "_layer": "flights",
                "_ts": int(time.time() * 1000),
                "_ttl": 60,
                "icao24": state[0],
                "callsign": (state[1] or "").strip(),
                "origin_country": state[2],
                "altitude_m": state[7] or state[13] or 0,
                "on_ground": bool(state[8]),
                "velocity_ms": state[9] or 0,
                "heading_deg": state[10] or 0,
                "vertical_rate": state[11] or 0,
                "entity_id": state[0],
            },
        )
