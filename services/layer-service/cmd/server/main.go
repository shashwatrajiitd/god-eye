package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"go.uber.org/zap"

	"github.com/pigeons-eye/layer-service/internal/config"
	"github.com/pigeons-eye/layer-service/internal/consumer"
	"github.com/pigeons-eye/layer-service/internal/handler"
	"github.com/pigeons-eye/layer-service/internal/store"
)

func main() {
	logger, _ := zap.NewProduction()
	defer logger.Sync()

	cfg := config.Load()

	// Connect to PostGIS
	db, err := store.NewPostgres(context.Background(), cfg.DatabaseURL)
	if err != nil {
		logger.Fatal("failed to connect to postgres", zap.Error(err))
	}
	defer db.Close()

	layerStore := store.NewLayerStore(db)
	featureStore := store.NewFeatureStore(db)

	// Start Kafka consumer for PostGIS writes
	kafkaConsumer := consumer.New(cfg.KafkaBrokers, cfg.KafkaTopics, featureStore, logger)
	go kafkaConsumer.Start(context.Background())

	// HTTP router
	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(30 * time.Second))
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{"*"},
		AllowedMethods:   []string{"GET", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: false,
		MaxAge:           300,
	}))

	h := handler.New(layerStore, featureStore, logger)

	r.Route("/api/v1", func(r chi.Router) {
		r.Get("/layers", h.ListLayers)
		r.Get("/layers/{layerId}", h.GetLayer)
		r.Get("/layers/{layerId}/features", h.GetFeatures)
		r.Get("/layers/{layerId}/features/{entityId}", h.GetFeature)
		r.Get("/health", h.Health)
	})

	r.Handle("/metrics", promhttp.Handler())

	addr := fmt.Sprintf(":%s", cfg.Port)
	srv := &http.Server{
		Addr:         addr,
		Handler:      r,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	done := make(chan os.Signal, 1)
	signal.Notify(done, os.Interrupt, syscall.SIGTERM)

	go func() {
		logger.Info("layer-service started", zap.String("addr", addr))
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("server error", zap.Error(err))
		}
	}()

	<-done
	logger.Info("shutting down")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	kafkaConsumer.Stop()
	srv.Shutdown(ctx)
}
