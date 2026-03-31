package com.pigeonseye.stream;

import org.apache.flink.api.common.eventtime.WatermarkStrategy;
import org.apache.flink.api.common.serialization.SimpleStringSchema;
import org.apache.flink.connector.kafka.sink.KafkaRecordSerializationSchema;
import org.apache.flink.connector.kafka.sink.KafkaSink;
import org.apache.flink.connector.kafka.source.KafkaSource;
import org.apache.flink.connector.kafka.source.enumerator.initializer.OffsetsInitializer;
import org.apache.flink.streaming.api.datastream.DataStream;
import org.apache.flink.streaming.api.environment.StreamExecutionEnvironment;

/**
 * Flink job that consumes raw.* Kafka topics, enriches each GeoJSON Feature
 * with an H3 cell index, and produces to corresponding enriched.* topics.
 */
public class GeoEnrichmentJob {

    private static final String[] DEFAULT_INPUT_TOPICS = {
        "raw.flights.positions",
        "raw.earthquakes.events",
        "raw.disasters.events",
        "raw.aqi.sensors",
        "raw.weather.forecast",
        "raw.fires.active",
        "raw.disease.outbreaks"
    };

    public static void main(String[] args) throws Exception {
        String brokers = envOrDefault("KAFKA_BROKERS", "localhost:9092");
        String topicsCsv = envOrDefault("KAFKA_INPUT_TOPICS", String.join(",", DEFAULT_INPUT_TOPICS));
        String outputPrefix = envOrDefault("KAFKA_OUTPUT_PREFIX", "enriched");

        String[] inputTopics = topicsCsv.split(",");

        StreamExecutionEnvironment env = StreamExecutionEnvironment.getExecutionEnvironment();

        GeoEnricher enricher = new GeoEnricher();

        for (String inputTopic : inputTopics) {
            String topic = inputTopic.trim();
            String outputTopic = topic.replaceFirst("^raw\\.", outputPrefix + ".");

            KafkaSource<String> source = KafkaSource.<String>builder()
                .setBootstrapServers(brokers)
                .setTopics(topic)
                .setGroupId("geo-enrichment-" + topic)
                .setStartingOffsets(OffsetsInitializer.latest())
                .setValueOnlyDeserializer(new SimpleStringSchema())
                .build();

            KafkaSink<String> sink = KafkaSink.<String>builder()
                .setBootstrapServers(brokers)
                .setRecordSerializer(
                    KafkaRecordSerializationSchema.builder()
                        .setTopic(outputTopic)
                        .setValueSerializationSchema(new SimpleStringSchema())
                        .build()
                )
                .build();

            DataStream<String> stream = env
                .fromSource(source, WatermarkStrategy.noWatermarks(), "kafka-" + topic);

            stream.map(enricher).name("enrich-" + topic)
                  .sinkTo(sink).name("sink-" + outputTopic);
        }

        env.execute("GeoEnrichmentJob");
    }

    private static String envOrDefault(String key, String defaultValue) {
        String val = System.getenv(key);
        return (val != null && !val.isEmpty()) ? val : defaultValue;
    }
}
