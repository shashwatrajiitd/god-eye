.PHONY: dev build lint typecheck test clean setup up down logs ps

# Development
dev:
	pnpm turbo run dev

build:
	pnpm turbo run build

lint:
	pnpm turbo run lint

typecheck:
	pnpm turbo run typecheck

test:
	pnpm turbo run test

clean:
	pnpm turbo run clean

setup:
	pnpm install
	cp -n .env.example .env 2>/dev/null || true

# Docker Compose
COMPOSE_FILE := infra/docker/docker-compose.yml

up-core:
	docker compose -f $(COMPOSE_FILE) --profile core up -d

up-kafka:
	docker compose -f $(COMPOSE_FILE) --profile core --profile kafka up -d

up-ingest:
	docker compose -f $(COMPOSE_FILE) --profile core --profile kafka --profile ingest up -d

up-stream:
	docker compose -f $(COMPOSE_FILE) --profile core --profile kafka --profile stream up -d

up-gateway:
	docker compose -f $(COMPOSE_FILE) --profile core --profile kafka --profile gateway up -d

up-analytics:
	docker compose -f $(COMPOSE_FILE) --profile core --profile kafka --profile analytics up -d

up-observe:
	docker compose -f $(COMPOSE_FILE) --profile core --profile observe up -d

up-all:
	docker compose -f $(COMPOSE_FILE) --profile core --profile kafka --profile ingest --profile gateway --profile analytics up -d

down:
	docker compose -f $(COMPOSE_FILE) --profile '*' down

logs:
	docker compose -f $(COMPOSE_FILE) logs -f $(SVC)

ps:
	docker compose -f $(COMPOSE_FILE) --profile '*' ps

stats:
	docker stats --no-stream

# Database
migrate:
	@echo "Running migrations..."
	docker compose -f $(COMPOSE_FILE) exec postgis psql -U pigeonseye -d pigeonseye -f /docker-entrypoint-initdb.d/migrations.sql

seed:
	@echo "Running seeds..."
	docker compose -f $(COMPOSE_FILE) exec postgis psql -U pigeonseye -d pigeonseye -f /docker-entrypoint-initdb.d/seeds.sql
