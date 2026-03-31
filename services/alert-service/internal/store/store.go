package store

import (
	"context"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/pigeons-eye/alert-service/internal/model"
)

type AlertRuleStore struct {
	pool *pgxpool.Pool
}

func New(pool *pgxpool.Pool) *AlertRuleStore {
	return &AlertRuleStore{pool: pool}
}

func (s *AlertRuleStore) List(ctx context.Context) ([]model.AlertRule, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT id, layer_id, field, operator, threshold, enabled, created_at, updated_at
		 FROM alert_rules ORDER BY created_at DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var rules []model.AlertRule
	for rows.Next() {
		var r model.AlertRule
		if err := rows.Scan(&r.ID, &r.LayerID, &r.Field, &r.Operator, &r.Threshold, &r.Enabled, &r.CreatedAt, &r.UpdatedAt); err != nil {
			return nil, err
		}
		rules = append(rules, r)
	}
	return rules, rows.Err()
}

func (s *AlertRuleStore) Create(ctx context.Context, r *model.AlertRule) error {
	r.ID = uuid.New()
	return s.pool.QueryRow(ctx,
		`INSERT INTO alert_rules (id, layer_id, field, operator, threshold, enabled, created_at, updated_at)
		 VALUES ($1,$2,$3,$4,$5,$6,NOW(),NOW())
		 RETURNING created_at, updated_at`,
		r.ID, r.LayerID, r.Field, r.Operator, r.Threshold, r.Enabled,
	).Scan(&r.CreatedAt, &r.UpdatedAt)
}

func (s *AlertRuleStore) Delete(ctx context.Context, id uuid.UUID) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM alert_rules WHERE id=$1`, id)
	return err
}

func (s *AlertRuleStore) ListEnabled(ctx context.Context) ([]model.AlertRule, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT id, layer_id, field, operator, threshold, enabled, created_at, updated_at
		 FROM alert_rules WHERE enabled=true`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var rules []model.AlertRule
	for rows.Next() {
		var r model.AlertRule
		if err := rows.Scan(&r.ID, &r.LayerID, &r.Field, &r.Operator, &r.Threshold, &r.Enabled, &r.CreatedAt, &r.UpdatedAt); err != nil {
			return nil, err
		}
		rules = append(rules, r)
	}
	return rules, rows.Err()
}
