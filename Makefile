.PHONY: help up up-oracle up-pg down restart logs sync dev dev-rest dev-graphql migrate seed build test typecheck

# Default target
.DEFAULT_GOAL := help

help: ## Show available Makefile commands
	@echo "=================================================="
	@echo "  Dev Lab / Playground Developer Makefile"
	@echo "=================================================="
	@echo "  make up           - Start all Docker Compose infrastructure (Oracle, PG, Redis)"
	@echo "  make up-oracle    - Start only Oracle DB container"
	@echo "  make up-pg        - Start only PostgreSQL & Redis containers"
	@echo "  make down         - Stop local Docker services (keeps data safe)"
	@echo "  make logs         - Follow Docker container logs"
	@echo "  make dev          - Start default active lab (@dev-lab/rest-api on port 8000)"
	@echo "  make dev-rest     - Start REST API lab (@dev-lab/rest-api on port 8000)"
	@echo "  make dev-graphql  - Start GraphQL Yoga lab (@dev-lab/graphql on port 4000)"
	@echo "  make migrate      - Run Kysely database migrations (@dev-lab/db)"
	@echo "  make seed         - Seed database with demo data (@dev-lab/db)"
	@echo "  make sync         - Sync remote Oracle DB to local Docker DB"
	@echo "  make test         - Run Vitest unit & integration tests across all labs"
	@echo "  make typecheck    - Run TypeScript type check across all packages"
	@echo "  make build        - Build production bundles"
	@echo "=================================================="

up: ## Start all Docker Compose services
	docker compose --profile all up -d

up-oracle: ## Start only Oracle container
	docker compose --profile oracle up -d

up-pg: ## Start PostgreSQL & Redis containers
	docker compose --profile postgres --profile redis up -d

down: ## Stop Docker services safely (data volumes preserved)
	docker compose down

restart: ## Restart Docker services
	docker compose restart

logs: ## View Docker container logs
	docker compose logs -f

dev: ## Start default active lab (REST API)
	pnpm --filter @dev-lab/rest-api dev

dev-rest: ## Start REST API lab
	pnpm --filter @dev-lab/rest-api dev

dev-graphql: ## Start GraphQL Yoga lab
	pnpm --filter @dev-lab/graphql dev

migrate: ## Run database migrations
	pnpm --filter @dev-lab/db db:migrate

seed: ## Seed demo data
	pnpm --filter @dev-lab/db db:seed

sync: ## Run Remote -> Local Oracle DB synchronization
	pnpm --filter @dev-lab/rest-api sync:db

test: ## Run Vitest test suite across all workspace labs
	pnpm -r test

typecheck: ## Run TypeScript typecheck across all workspace packages
	pnpm -r typecheck

build: ## Build production bundle
	pnpm -r build
