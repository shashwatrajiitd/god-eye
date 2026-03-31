package store

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/pigeons-eye/layer-service/internal/model"
)

type LayerStore struct {
	db *pgxpool.Pool
}

func NewLayerStore(db *pgxpool.Pool) *LayerStore {
	return &LayerStore{db: db}
}

func (s *LayerStore) List(ctx context.Context) ([]model.Layer, error) {
	rows, err := s.db.Query(ctx,
		`SELECT id, label, category, source, COALESCE(description,''), COALESCE(update_frequency,''), enabled, created_at, updated_at
		 FROM layer_registry
		 WHERE enabled = true
		 ORDER BY category, label`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var layers []model.Layer
	for rows.Next() {
		var l model.Layer
		if err := rows.Scan(&l.ID, &l.Label, &l.Category, &l.Source, &l.Description, &l.UpdateFrequency, &l.Enabled, &l.CreatedAt, &l.UpdatedAt); err != nil {
			return nil, err
		}
		layers = append(layers, l)
	}
	return layers, rows.Err()
}

func (s *LayerStore) GetByID(ctx context.Context, id string) (*model.Layer, error) {
	var l model.Layer
	err := s.db.QueryRow(ctx,
		`SELECT id, label, category, source, COALESCE(description,''), COALESCE(update_frequency,''), enabled, created_at, updated_at
		 FROM layer_registry WHERE id = $1`, id).
		Scan(&l.ID, &l.Label, &l.Category, &l.Source, &l.Description, &l.UpdateFrequency, &l.Enabled, &l.CreatedAt, &l.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &l, nil
}
