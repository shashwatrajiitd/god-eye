package main

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"github.com/segmentio/kafka-go"
	"go.uber.org/zap"

	"github.com/pigeons-eye/alert-service/internal/config"
	"github.com/pigeons-eye/alert-service/internal/evaluator"
	"github.com/pigeons-eye/alert-service/internal/handler"
	"github.com/pigeons-eye/alert-service/internal/store"
)

func main() {
	logger, _ := zap.NewProduction()
	defer logger.Sync()

	cfg := config.Load()

	// Database
	pool, err := pgxpool.New(context.Background(), cfg.DatabaseURL)
	if err != nil {
		logger.Fatal("connect db", zap.Error(err))
	}
	defer pool.Close()

	ruleStore := store.New(pool)
	eval := evaluator.New(ruleStore, cfg.KafkaBrokers, logger)
	defer eval.Close()

	h := handler.New(ruleStore, logger)

	// Router
	r := chi.NewRouter()
	r.Use(middleware.Recoverer)
	r.Use(middleware.RealIP)

	r.Get("/api/v1/health", h.Health)
	r.Get("/metrics", promhttp.Handler().ServeHTTP)

	r.Route("/api/v1/alerts", func(r chi.Router) {
		r.Get("/", h.List)
		r.Post("/", h.Create)
		r.Delete("/{id}", h.Delete)
	})

	// Context for graceful shutdown
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// Refresh rules periodically
	go eval.RefreshLoop(ctx, 15*time.Second)

	// Kafka consumer
	go consumeKafka(ctx, cfg, eval, logger)

	srv := &http.Server{
		Addr:    ":" + cfg.Port,
		Handler: r,
	}

	// Graceful shutdown
	go func() {
		sigCh := make(chan os.Signal, 1)
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		<-sigCh
		logger.Info("shutting down")
		cancel()

		shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer shutdownCancel()
		srv.Shutdown(shutdownCtx)
	}()

	logger.Info("alert-service starting", zap.String("port", cfg.Port))
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		logger.Fatal("server error", zap.Error(err))
	}
}

func consumeKafka(ctx context.Context, cfg config.Config, eval *evaluator.Evaluator, logger *zap.Logger) {
	reader := kafka.NewReader(kafka.ReaderConfig{
		Brokers:     cfg.KafkaBrokers,
		GroupID:     "alert-service",
		GroupTopics: cfg.KafkaTopics,
		MinBytes:    1e3,
		MaxBytes:    10e6,
		StartOffset: kafka.LastOffset,
	})
	defer reader.Close()

	logger.Info("kafka consumer started", zap.Strings("topics", cfg.KafkaTopics))

	for {
		msg, err := reader.FetchMessage(ctx)
		if err != nil {
			if ctx.Err() != nil {
				return
			}
			logger.Error("kafka fetch", zap.Error(err))
			time.Sleep(time.Second)
			continue
		}

		// Derive layer from topic: "enriched.ais" -> "ais"
		layer := msg.Topic
		if parts := strings.SplitN(msg.Topic, ".", 2); len(parts) == 2 {
			layer = parts[1]
		}

		var raw json.RawMessage
		if err := json.Unmarshal(msg.Value, &raw); err != nil {
			logger.Warn("bad message", zap.Error(err))
			reader.CommitMessages(ctx, msg)
			continue
		}

		alerts := eval.Evaluate(ctx, layer, raw)
		if len(alerts) > 0 {
			eval.ProduceAlerts(ctx, alerts)
			logger.Info("alerts fired", zap.Int("count", len(alerts)), zap.String("layer", layer))
		}

		reader.CommitMessages(ctx, msg)
	}
}
