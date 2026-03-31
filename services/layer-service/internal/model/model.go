package model

import "time"

// Layer represents a row in layer_registry.
type Layer struct {
	ID              string    `json:"id"`
	Label           string    `json:"label"`
	Category        string    `json:"category"`
	Source          string    `json:"source"`
	Description     string    `json:"description"`
	UpdateFrequency string    `json:"update_frequency"`
	Enabled         bool      `json:"enabled"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

// CanonicalFeature is the GeoJSON envelope from Kafka.
type CanonicalFeature struct {
	Type       string                 `json:"type"`
	Geometry   Geometry               `json:"geometry"`
	Properties map[string]interface{} `json:"properties"`
}

type Geometry struct {
	Type        string    `json:"type"`
	Coordinates []float64 `json:"coordinates"`
}

// FeatureRow represents a stored feature for API responses.
type FeatureRow struct {
	EntityID   string                 `json:"entity_id"`
	LayerID    string                 `json:"layer_id"`
	Lon        float64                `json:"lon"`
	Lat        float64                `json:"lat"`
	Properties map[string]interface{} `json:"properties"`
	CapturedAt time.Time              `json:"captured_at"`
}

// GeoJSONResponse is the API envelope for feature queries.
type GeoJSONResponse struct {
	Type     string           `json:"type"`
	Features []GeoJSONFeature `json:"features"`
}

type GeoJSONFeature struct {
	Type       string                 `json:"type"`
	Geometry   Geometry               `json:"geometry"`
	Properties map[string]interface{} `json:"properties"`
}
