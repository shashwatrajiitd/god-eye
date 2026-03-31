package evaluator

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/segmentio/kafka-go"
	"go.uber.org/zap"

	"github.com/pigeons-eye/alert-service/internal/model"
	"github.com/pigeons-eye/alert-service/internal/store"
)

type Evaluator struct {
	store    *store.AlertRuleStore
	writer   *kafka.Writer
	logger   *zap.Logger
	mu       sync.RWMutex
	rules    []model.AlertRule
}

func New(s *store.AlertRuleStore, brokers []string, logger *zap.Logger) *Evaluator {
	w := &kafka.Writer{
		Addr:     kafka.TCP(brokers...),
		Topic:    "alerts.all",
		Balancer: &kafka.LeastBytes{},
	}
	return &Evaluator{store: s, writer: w, logger: logger}
}

// RefreshLoop periodically reloads enabled rules from the DB.
func (e *Evaluator) RefreshLoop(ctx context.Context, interval time.Duration) {
	e.refresh(ctx)
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			e.refresh(ctx)
		}
	}
}

func (e *Evaluator) refresh(ctx context.Context) {
	rules, err := e.store.ListEnabled(ctx)
	if err != nil {
		e.logger.Error("refresh rules", zap.Error(err))
		return
	}
	e.mu.Lock()
	e.rules = rules
	e.mu.Unlock()
	e.logger.Debug("rules refreshed", zap.Int("count", len(rules)))
}

// Evaluate checks a feature (as raw JSON) against all enabled rules and returns fired alerts.
func (e *Evaluator) Evaluate(ctx context.Context, layer string, raw json.RawMessage) []model.Alert {
	var feature struct {
		Properties map[string]interface{} `json:"properties"`
		ID         string                 `json:"id"`
	}
	if err := json.Unmarshal(raw, &feature); err != nil {
		e.logger.Warn("unmarshal feature", zap.Error(err))
		return nil
	}

	entityID := feature.ID
	if entityID == "" {
		if v, ok := feature.Properties["id"]; ok {
			entityID = fmt.Sprintf("%v", v)
		}
	}

	e.mu.RLock()
	rules := e.rules
	e.mu.RUnlock()

	var alerts []model.Alert
	for _, rule := range rules {
		if rule.LayerID != "" && rule.LayerID != layer {
			continue
		}
		val, ok := feature.Properties[rule.Field]
		if !ok {
			continue
		}
		actual, ok := toFloat64(val)
		if !ok {
			continue
		}
		if !compare(actual, rule.Operator, rule.Threshold) {
			continue
		}
		alerts = append(alerts, model.Alert{
			ID:          uuid.New(),
			RuleID:      rule.ID,
			Layer:       layer,
			Field:       rule.Field,
			Operator:    rule.Operator,
			Threshold:   rule.Threshold,
			ActualValue: actual,
			EntityID:    entityID,
			TriggeredAt: time.Now().UTC(),
			Message:     fmt.Sprintf("Alert: %s %s %.2f (actual %.2f) on entity %s", rule.Field, rule.Operator, rule.Threshold, actual, entityID),
		})
	}
	return alerts
}

// ProduceAlerts writes fired alerts to the alerts.all Kafka topic.
func (e *Evaluator) ProduceAlerts(ctx context.Context, alerts []model.Alert) {
	for _, a := range alerts {
		data, err := json.Marshal(a)
		if err != nil {
			e.logger.Error("marshal alert", zap.Error(err))
			continue
		}
		if err := e.writer.WriteMessages(ctx, kafka.Message{
			Key:   []byte(a.EntityID),
			Value: data,
		}); err != nil {
			e.logger.Error("produce alert", zap.Error(err))
		}
	}
}

func (e *Evaluator) Close() error {
	return e.writer.Close()
}

func compare(actual float64, op string, threshold float64) bool {
	switch op {
	case "gt":
		return actual > threshold
	case "lt":
		return actual < threshold
	case "eq":
		return actual == threshold
	case "gte":
		return actual >= threshold
	case "lte":
		return actual <= threshold
	default:
		return false
	}
}

func toFloat64(v interface{}) (float64, bool) {
	switch n := v.(type) {
	case float64:
		return n, true
	case float32:
		return float64(n), true
	case int:
		return float64(n), true
	case int64:
		return float64(n), true
	case json.Number:
		f, err := n.Float64()
		return f, err == nil
	default:
		return 0, false
	}
}
