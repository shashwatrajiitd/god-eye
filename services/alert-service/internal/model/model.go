package model

import (
	"time"

	"github.com/google/uuid"
)

type AlertRule struct {
	ID        uuid.UUID `json:"id"`
	LayerID   string    `json:"layer_id"`
	Field     string    `json:"field"`
	Operator  string    `json:"operator"`
	Threshold float64   `json:"threshold"`
	Enabled   bool      `json:"enabled"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Alert struct {
	ID          uuid.UUID `json:"id"`
	RuleID      uuid.UUID `json:"rule_id"`
	Layer       string    `json:"layer"`
	Field       string    `json:"field"`
	Operator    string    `json:"operator"`
	Threshold   float64   `json:"threshold"`
	ActualValue float64   `json:"actual_value"`
	EntityID    string    `json:"entity_id"`
	TriggeredAt time.Time `json:"triggered_at"`
	Message     string    `json:"message"`
}
