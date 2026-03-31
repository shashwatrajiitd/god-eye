package handler

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"go.uber.org/zap"

	"github.com/pigeons-eye/layer-service/internal/model"
	"github.com/pigeons-eye/layer-service/internal/store"
)

type Handler struct {
	layers   *store.LayerStore
	features *store.FeatureStore
	logger   *zap.Logger
}

func New(layers *store.LayerStore, features *store.FeatureStore, logger *zap.Logger) *Handler {
	return &Handler{layers: layers, features: features, logger: logger}
}

func (h *Handler) writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func (h *Handler) writeError(w http.ResponseWriter, status int, msg string) {
	h.writeJSON(w, status, map[string]string{"error": msg})
}

// GET /api/v1/layers
func (h *Handler) ListLayers(w http.ResponseWriter, r *http.Request) {
	layers, err := h.layers.List(r.Context())
	if err != nil {
		h.logger.Error("list layers", zap.Error(err))
		h.writeError(w, http.StatusInternalServerError, "failed to list layers")
		return
	}
	h.writeJSON(w, http.StatusOK, layers)
}

// GET /api/v1/layers/{layerId}
func (h *Handler) GetLayer(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "layerId")
	layer, err := h.layers.GetByID(r.Context(), id)
	if err != nil {
		h.writeError(w, http.StatusNotFound, "layer not found")
		return
	}
	h.writeJSON(w, http.StatusOK, layer)
}

// GET /api/v1/layers/{layerId}/features?bbox=minLon,minLat,maxLon,maxLat&limit=5000
func (h *Handler) GetFeatures(w http.ResponseWriter, r *http.Request) {
	layerID := chi.URLParam(r, "layerId")

	bboxStr := r.URL.Query().Get("bbox")
	bbox := [4]float64{-180, -90, 180, 90} // default: whole world

	if bboxStr != "" {
		parts := splitComma(bboxStr)
		if len(parts) == 4 {
			for i, p := range parts {
				if v, err := strconv.ParseFloat(p, 64); err == nil {
					bbox[i] = v
				}
			}
		}
	}

	limit := 5000
	if l := r.URL.Query().Get("limit"); l != "" {
		if v, err := strconv.Atoi(l); err == nil && v > 0 {
			limit = v
		}
	}

	features, err := h.features.QueryByBBox(r.Context(), layerID, bbox, limit)
	if err != nil {
		h.logger.Error("query features", zap.String("layer", layerID), zap.Error(err))
		h.writeError(w, http.StatusInternalServerError, "query failed")
		return
	}

	// Build GeoJSON FeatureCollection
	geoFeatures := make([]model.GeoJSONFeature, 0, len(features))
	for _, f := range features {
		geoFeatures = append(geoFeatures, model.GeoJSONFeature{
			Type: "Feature",
			Geometry: model.Geometry{
				Type:        "Point",
				Coordinates: []float64{f.Lon, f.Lat},
			},
			Properties: f.Properties,
		})
	}

	resp := model.GeoJSONResponse{
		Type:     "FeatureCollection",
		Features: geoFeatures,
	}
	h.writeJSON(w, http.StatusOK, resp)
}

// GET /api/v1/layers/{layerId}/features/{entityId}
func (h *Handler) GetFeature(w http.ResponseWriter, r *http.Request) {
	layerID := chi.URLParam(r, "layerId")
	entityID := chi.URLParam(r, "entityId")

	f, err := h.features.GetByEntityID(r.Context(), layerID, entityID)
	if err != nil {
		h.writeError(w, http.StatusNotFound, "entity not found")
		return
	}

	resp := model.GeoJSONFeature{
		Type: "Feature",
		Geometry: model.Geometry{
			Type:        "Point",
			Coordinates: []float64{f.Lon, f.Lat},
		},
		Properties: f.Properties,
	}
	h.writeJSON(w, http.StatusOK, resp)
}

// GET /api/v1/health
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	h.writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func splitComma(s string) []string {
	result := []string{}
	current := ""
	for _, c := range s {
		if c == ',' {
			result = append(result, current)
			current = ""
		} else {
			current += string(c)
		}
	}
	if current != "" {
		result = append(result, current)
	}
	return result
}
