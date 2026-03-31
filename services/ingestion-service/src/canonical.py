"""Canonical GeoJSON envelope model matching TRD section 6.1."""

from typing import Any
from pydantic import BaseModel, Field


class CanonicalGeometry(BaseModel):
    type: str = "Point"
    coordinates: list[float]


class CanonicalProperties(BaseModel):
    source: str = Field(alias="_source")
    layer: str = Field(alias="_layer")
    ts: int = Field(alias="_ts")
    ttl: int = Field(alias="_ttl")

    model_config = {"populate_by_name": True, "extra": "allow"}


class CanonicalFeature(BaseModel):
    type: str = "Feature"
    geometry: CanonicalGeometry
    properties: dict[str, Any]

    def to_kafka_value(self) -> dict:
        return self.model_dump()
