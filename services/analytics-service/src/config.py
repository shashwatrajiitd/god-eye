from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    CLICKHOUSE_HOST: str = "localhost"
    CLICKHOUSE_PORT: int = 8123
    CLICKHOUSE_USER: str = "pigeonseye"
    CLICKHOUSE_PASSWORD: str = "pigeonseye_dev"
    CLICKHOUSE_DB: str = "pigeonseye"
    PORT: int = 4003

    class Config:
        env_prefix = ""


settings = Settings()
