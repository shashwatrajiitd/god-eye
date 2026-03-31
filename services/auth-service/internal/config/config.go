package config

import (
	"os"
	"time"
)

type Config struct {
	Port      string
	JWTSecret string
	JWTExpiry time.Duration
	// Dev-mode credentials (in production, use Keycloak)
	DevUser string
	DevPass string
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func Load() *Config {
	return &Config{
		Port:      getEnv("PORT", "4004"),
		JWTSecret: getEnv("JWT_SECRET", "pigeonseye-dev-secret-change-in-prod"),
		JWTExpiry: 24 * time.Hour,
		DevUser:   getEnv("DEV_USER", "admin"),
		DevPass:   getEnv("DEV_PASS", "admin"),
	}
}
