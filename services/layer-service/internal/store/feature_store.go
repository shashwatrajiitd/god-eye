package store

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/pigeons-eye/layer-service/internal/model"
)

type FeatureStore struct {
	db *pgxpool.Pool
}

func NewFeatureStore(db *pgxpool.Pool) *FeatureStore {
	return &FeatureStore{db: db}
}

// Upsert writes a canonical feature into entity_snapshots.
func (s *FeatureStore) Upsert(ctx context.Context, f *model.CanonicalFeature) error {
	props := f.Properties
	layerID, _ := props["_layer"].(string)
	entityID, _ := props["entity_id"].(string)

	if layerID == "" || len(f.Geometry.Coordinates) < 2 {
		return fmt.Errorf("invalid feature: missing layer or coordinates")
	}

	lon := f.Geometry.Coordinates[0]
	lat := f.Geometry.Coordinates[1]

	_, err := s.db.Exec(ctx,
		`INSERT INTO entity_snapshots (layer_id, entity_id, geom, properties, captured_at)
		 VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326), $5, $6)`,
		layerID, entityID, lon, lat, props, time.Now())
	return err
}

// UpsertBatch writes multiple features in a single transaction.
func (s *FeatureStore) UpsertBatch(ctx context.Context, features []*model.CanonicalFeature) error {
	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	for _, f := range features {
		props := f.Properties
		layerID, _ := props["_layer"].(string)
		entityID, _ := props["entity_id"].(string)

		if layerID == "" || len(f.Geometry.Coordinates) < 2 {
			continue
		}

		lon := f.Geometry.Coordinates[0]
		lat := f.Geometry.Coordinates[1]

		_, err := tx.Exec(ctx,
			`INSERT INTO entity_snapshots (layer_id, entity_id, geom, properties, captured_at)
			 VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326), $5, $6)`,
			layerID, entityID, lon, lat, props, time.Now())
		if err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}

// QueryByBBox returns features within a bounding box for a given layer.
func (s *FeatureStore) QueryByBBox(ctx context.Context, layerID string, bbox [4]float64, limit int) ([]model.FeatureRow, error) {
	if limit <= 0 || limit > 10000 {
		limit = 5000
	}

	rows, err := s.db.Query(ctx,
		`SELECT DISTINCT ON (entity_id)
		   entity_id, layer_id, ST_X(geom), ST_Y(geom), properties, captured_at
		 FROM entity_snapshots
		 WHERE layer_id = $1
		   AND geom && ST_MakeEnvelope($2, $3, $4, $5, 4326)
		 ORDER BY entity_id, captured_at DESC
		 LIMIT $6`,
		layerID, bbox[0], bbox[1], bbox[2], bbox[3], limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var features []model.FeatureRow
	for rows.Next() {
		var f model.FeatureRow
		if err := rows.Scan(&f.EntityID, &f.LayerID, &f.Lon, &f.Lat, &f.Properties, &f.CapturedAt); err != nil {
			return nil, err
		}
		features = append(features, f)
	}
	return features, rows.Err()
}

// GetByEntityID returns the latest snapshot for a specific entity.
func (s *FeatureStore) GetByEntityID(ctx context.Context, layerID, entityID string) (*model.FeatureRow, error) {
	var f model.FeatureRow
	err := s.db.QueryRow(ctx,
		`SELECT entity_id, layer_id, ST_X(geom), ST_Y(geom), properties, captured_at
		 FROM entity_snapshots
		 WHERE layer_id = $1 AND entity_id = $2
		 ORDER BY captured_at DESC
		 LIMIT 1`,
		layerID, entityID).
		Scan(&f.EntityID, &f.LayerID, &f.Lon, &f.Lat, &f.Properties, &f.CapturedAt)
	if err != nil {
		return nil, err
	}
	return &f, nil
}
