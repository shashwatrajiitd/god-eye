import clickhouse_connect
from clickhouse_connect.driver import Client
import structlog

from src.config import settings

logger = structlog.get_logger()

_client: Client | None = None


def get_client() -> Client:
    if _client is None:
        raise RuntimeError("ClickHouse client not initialised")
    return _client


async def connect() -> None:
    global _client
    _client = clickhouse_connect.get_client(
        host=settings.CLICKHOUSE_HOST,
        port=settings.CLICKHOUSE_PORT,
        username=settings.CLICKHOUSE_USER,
        password=settings.CLICKHOUSE_PASSWORD,
        database=settings.CLICKHOUSE_DB,
    )
    logger.info("clickhouse_connected", host=settings.CLICKHOUSE_HOST)


async def disconnect() -> None:
    global _client
    if _client:
        _client.close()
        _client = None
        logger.info("clickhouse_disconnected")
