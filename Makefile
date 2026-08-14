.PHONY: help up down restart logs sync dev build test typecheck

# Default target
.DEFAULT_GOAL := help

help: ## Show available Makefile commands
	@echo "=================================================="
	@echo "  Dev Lab / Playground Developer Makefile"
	@echo "=================================================="
	@echo "  make up        - Start local Docker Compose services"
	@echo "  make down      - Stop local Docker services (keeps data safe)"
	@echo "  make restart   - Restart local Docker services"
	@echo "  make logs      - Follow Docker container logs"
	@echo "  make sync      - Sync remote Oracle DB to local Docker DB"
	@echo "  make dev       - Start development server (pnpm run dev)"
	@echo "  make test      - Run Vitest unit & integration tests"
	@echo "  make typecheck - Run TypeScript type check"
	@echo "  make build     - Build production bundle"
	@echo "=================================================="

up: ## Start Docker Compose services
	docker compose up -d

down: ## Stop Docker services safely (data volume remains preserved)
	docker compose down

restart: ## Restart Docker services
	docker compose restart

logs: ## View Docker container logs
	docker compose logs -f

sync: ## Run Remote -> Local DB synchronization
	pnpm run sync:db

dev: ## Start dev server
	pnpm run dev

test: ## Run Vitest test suite
	pnpm run test

typecheck: ## Run TypeScript typecheck
	pnpm run typecheck

build: ## Build production bundle
	pnpm run build
