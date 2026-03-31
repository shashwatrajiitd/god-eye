from datetime import datetime

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from src.db import get_client

router = APIRouter(prefix="/analytics")


# ── Request / Response models ────────────────────────────────────────

class TimeRange(BaseModel):
    start: datetime
    end: datetime


class HeatmapRequest(BaseModel):
    layer_id: str
    field: str
    resolution: int = Field(ge=1, le=7, description="H3 resolution 1-7")
    time_range: TimeRange


class HeatmapCell(BaseModel):
    h3_cell: str
    avg_value: float
    count: int


class TimeseriesPoint(BaseModel):
    ts: datetime
    value: float


class LayerSummary(BaseModel):
    layer_id: str
    feature_count: int
    last_update: datetime | None


# ── Endpoints ────────────────────────────────────────────────────────

@router.post("/heatmap", response_model=list[HeatmapCell])
async def heatmap(req: HeatmapRequest):
    client = get_client()
    query = """
        SELECT h3_cell,
               avg(toFloat64OrZero(JSONExtractString(properties, {field:String}))) AS avg_value,
               count(*) AS cnt
        FROM entity_events
        WHERE layer_id = {layer_id:String}
          AND event_time BETWEEN {start:DateTime} AND {end:DateTime}
        GROUP BY h3_cell
    """
    result = client.query(
        query,
        parameters={
            "field": req.field,
            "layer_id": req.layer_id,
            "start": req.time_range.start.isoformat(),
            "end": req.time_range.end.isoformat(),
        },
    )
    return [
        HeatmapCell(h3_cell=row[0], avg_value=row[1], count=row[2])
        for row in result.result_rows
    ]


@router.get("/timeseries", response_model=list[TimeseriesPoint])
async def timeseries(
    layer_id: str = Query(...),
    entity_id: str = Query(...),
    field: str = Query(...),
    start: datetime = Query(...),
    end: datetime = Query(...),
):
    client = get_client()
    query = """
        SELECT event_time,
               toFloat64OrZero(JSONExtractString(properties, {field:String})) AS value
        FROM entity_events
        WHERE layer_id = {layer_id:String}
          AND entity_id = {entity_id:String}
          AND event_time BETWEEN {start:DateTime} AND {end:DateTime}
        ORDER BY event_time
    """
    result = client.query(
        query,
        parameters={
            "field": field,
            "layer_id": layer_id,
            "entity_id": entity_id,
            "start": start.isoformat(),
            "end": end.isoformat(),
        },
    )
    return [
        TimeseriesPoint(ts=row[0], value=row[1]) for row in result.result_rows
    ]


@router.get("/summary", response_model=list[LayerSummary])
async def summary():
    client = get_client()
    query = """
        SELECT layer_id,
               count()        AS feature_count,
               max(event_time) AS last_update
        FROM entity_events
        GROUP BY layer_id
    """
    result = client.query(query)
    return [
        LayerSummary(layer_id=row[0], feature_count=row[1], last_update=row[2])
        for row in result.result_rows
    ]
