package handler

import (
	"encoding/json"
	"net/http"

	"go.uber.org/zap"

	"github.com/pigeons-eye/auth-service/internal/auth"
	"github.com/pigeons-eye/auth-service/internal/config"
)

type Handler struct {
	jwt    *auth.JWTService
	cfg    *config.Config
	logger *zap.Logger
}

func New(jwt *auth.JWTService, cfg *config.Config, logger *zap.Logger) *Handler {
	return &Handler{jwt: jwt, cfg: cfg, logger: logger}
}

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type tokenResponse struct {
	Token     string `json:"token"`
	ExpiresIn int    `json:"expires_in"`
}

func (h *Handler) writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

// POST /api/v1/auth/login
func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request"})
		return
	}

	// Dev mode: simple credential check
	if req.Username != h.cfg.DevUser || req.Password != h.cfg.DevPass {
		h.writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "invalid credentials"})
		return
	}

	token, err := h.jwt.Generate(req.Username, "admin")
	if err != nil {
		h.logger.Error("token generation failed", zap.Error(err))
		h.writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "token generation failed"})
		return
	}

	h.writeJSON(w, http.StatusOK, tokenResponse{
		Token:     token,
		ExpiresIn: 86400,
	})
}

// POST /api/v1/auth/refresh
func (h *Handler) Refresh(w http.ResponseWriter, r *http.Request) {
	authHeader := r.Header.Get("Authorization")
	if len(authHeader) < 8 || authHeader[:7] != "Bearer " {
		h.writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "missing token"})
		return
	}

	claims, err := h.jwt.Validate(authHeader[7:])
	if err != nil {
		h.writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "invalid token"})
		return
	}

	newToken, err := h.jwt.Generate(claims.UserID, claims.Role)
	if err != nil {
		h.writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "refresh failed"})
		return
	}

	h.writeJSON(w, http.StatusOK, tokenResponse{
		Token:     newToken,
		ExpiresIn: 86400,
	})
}

// GET /api/v1/auth/health
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	h.writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}
