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

func Load() Config {
	return Config{
		Port:         getEnv("PORT", "4002"),
		DatabaseURL:  getEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/godseye?sslmode=disable"),
		KafkaBrokers: strings.Split(getEnv("KAFKA_BROKERS", "localhost:9092"), ","),
		KafkaTopics:  strings.Split(getEnv("KAFKA_TOPICS", "enriched.ais,enriched.adsb,enriched.radar"), ","),
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
