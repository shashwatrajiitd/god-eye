from contextlib import asynccontextmanager

from fastapi import FastAPI
from prometheus_fastapi_instrumentator import Instrumentator

from src.db import connect, disconnect
from src.routes.analytics import router as analytics_router
from src.routes.health import router as health_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await connect()
    yield
    await disconnect()


app = FastAPI(title="Pigeon's Eye Analytics", lifespan=lifespan)

Instrumentator().instrument(app).expose(app)

app.include_router(health_router)
app.include_router(analytics_router)
