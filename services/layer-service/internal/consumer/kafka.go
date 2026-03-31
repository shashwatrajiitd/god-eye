package consumer

import (
	"context"
	"encoding/json"
	"sync"
	"time"

	"github.com/segmentio/kafka-go"
	"go.uber.org/zap"

	"github.com/pigeons-eye/layer-service/internal/model"
	"github.com/pigeons-eye/layer-service/internal/store"
)

const batchSize = 100
const batchTimeout = 2 * time.Second

type Consumer struct {
	brokers      []string
	topics       []string
	featureStore *store.FeatureStore
	logger       *zap.Logger
	cancel       context.CancelFunc
	wg           sync.WaitGroup
}

func New(brokers, topics []string, fs *store.FeatureStore, logger *zap.Logger) *Consumer {
	return &Consumer{
		brokers:      brokers,
		topics:       topics,
		featureStore: fs,
		logger:       logger,
	}
}

func (c *Consumer) Start(ctx context.Context) {
	ctx, c.cancel = context.WithCancel(ctx)

	for _, topic := range c.topics {
		c.wg.Add(1)
		go c.consumeTopic(ctx, topic)
	}

	c.wg.Wait()
}

func (c *Consumer) Stop() {
	if c.cancel != nil {
		c.cancel()
	}
	c.wg.Wait()
}

func (c *Consumer) consumeTopic(ctx context.Context, topic string) {
	defer c.wg.Done()

	reader := kafka.NewReader(kafka.ReaderConfig{
		Brokers:        c.brokers,
		Topic:          topic,
		GroupID:        "layer-service",
		MinBytes:       1e3,  // 1KB
		MaxBytes:       10e6, // 10MB
		CommitInterval: time.Second,
		StartOffset:    kafka.LastOffset,
	})
	defer reader.Close()

	c.logger.Info("kafka consumer started", zap.String("topic", topic))

	batch := make([]*model.CanonicalFeature, 0, batchSize)
	ticker := time.NewTicker(batchTimeout)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			c.flushBatch(ctx, batch)
			return
		case <-ticker.C:
			if len(batch) > 0 {
				c.flushBatch(ctx, batch)
				batch = batch[:0]
			}
		default:
			msg, err := reader.FetchMessage(ctx)
			if err != nil {
				if ctx.Err() != nil {
					return
				}
				c.logger.Warn("kafka fetch error", zap.String("topic", topic), zap.Error(err))
				time.Sleep(time.Second)
				continue
			}

			var feature model.CanonicalFeature
			if err := json.Unmarshal(msg.Value, &feature); err != nil {
				c.logger.Warn("unmarshal error", zap.String("topic", topic), zap.Error(err))
				reader.CommitMessages(ctx, msg)
				continue
			}

			batch = append(batch, &feature)

			if len(batch) >= batchSize {
				c.flushBatch(ctx, batch)
				batch = batch[:0]
			}

			reader.CommitMessages(ctx, msg)
		}
	}
}

func (c *Consumer) flushBatch(ctx context.Context, batch []*model.CanonicalFeature) {
	if len(batch) == 0 {
		return
	}

	flushCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	if err := c.featureStore.UpsertBatch(flushCtx, batch); err != nil {
		c.logger.Error("batch upsert failed", zap.Int("count", len(batch)), zap.Error(err))
		return
	}

	c.logger.Debug("batch upserted", zap.Int("count", len(batch)))
}
