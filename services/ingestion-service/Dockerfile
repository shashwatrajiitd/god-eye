FROM python:3.12-slim

WORKDIR /app

# Install system deps for feedparser/lxml
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libxml2-dev libxslt1-dev && \
    rm -rf /var/lib/apt/lists/*

COPY pyproject.toml .
RUN pip install --no-cache-dir .

COPY src/ src/

# Default: run the connector specified by CONNECTOR env var
ENV CONNECTOR=usgs
ENV KAFKA_BROKERS=kafka:29092

ENTRYPOINT ["python", "-m", "src.main"]
CMD ["usgs", "--kafka-brokers", "kafka:29092"]
