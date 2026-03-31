package config

import (
	"os"
	"strings"
)

type Config struct {
	Port        string
	DatabaseURL string
	KafkaBrokers []string
	KafkaTopics  []string
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func Load() *Config {
	brokers := strings.Split(getEnv("KAFKA_BROKERS", "localhost:9092"), ",")
	topics := strings.Split(getEnv("KAFKA_TOPICS",
		"raw.flights.positions,raw.earthquakes.events,raw.disasters.events,raw.aqi.sensors,raw.weather.forecast,raw.fires.active,raw.disease.outbreaks"), ",")

	return &Config{
		Port:         getEnv("PORT", "4000"),
		DatabaseURL:  getEnv("DATABASE_URL", "postgres://pigeonseye:pigeonseye_dev@localhost:5432/pigeonseye?sslmode=disable"),
		KafkaBrokers: brokers,
		KafkaTopics:  topics,
	}
}
