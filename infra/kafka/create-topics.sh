#!/bin/bash
set -e

KAFKA_BROKER="kafka:29092"

echo "Waiting for Kafka to be ready..."
cub kafka-ready -b $KAFKA_BROKER 1 60

echo "Creating Kafka topics..."

# Raw topics (from connectors)
kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.flights.positions --partitions 12 --replication-factor 1 \
  --config retention.ms=3600000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.ais.vessels --partitions 12 --replication-factor 1 \
  --config retention.ms=86400000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.weather.radar --partitions 6 --replication-factor 1 \
  --config retention.ms=21600000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.weather.forecast --partitions 6 --replication-factor 1 \
  --config retention.ms=86400000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.aqi.sensors --partitions 6 --replication-factor 1 \
  --config retention.ms=604800000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.gtfs.vehicles --partitions 6 --replication-factor 1 \
  --config retention.ms=3600000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.disasters.events --partitions 6 --replication-factor 1 \
  --config retention.ms=604800000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.earthquakes.events --partitions 6 --replication-factor 1 \
  --config retention.ms=604800000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.fires.active --partitions 6 --replication-factor 1 \
  --config retention.ms=604800000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic raw.disease.outbreaks --partitions 6 --replication-factor 1 \
  --config retention.ms=604800000

# Enriched topics (from Flink)
kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic enriched.flights.positions --partitions 12 --replication-factor 1 \
  --config retention.ms=86400000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic enriched.ais.vessels --partitions 12 --replication-factor 1 \
  --config retention.ms=86400000

kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic enriched.aqi.sensors --partitions 6 --replication-factor 1 \
  --config retention.ms=604800000

# Alert topic
kafka-topics --create --if-not-exists --bootstrap-server $KAFKA_BROKER \
  --topic alerts.all --partitions 6 --replication-factor 1 \
  --config retention.ms=604800000

echo "All topics created successfully!"
kafka-topics --list --bootstrap-server $KAFKA_BROKER
