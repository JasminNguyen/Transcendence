COMPOSE_DEV_FILE := ./docker/docker-compose.dev.yml
COMPOSE_DEV := docker compose --env-file .env -f $(COMPOSE_DEV_FILE)
COMPOSE_PROD_FILE := ./docker/docker-compose.prod.yml
COMPOSE_PROD := docker compose --env-file .env -f $(COMPOSE_PROD_FILE)
NODE_VERSION := 20.19
PNPM_VERSION := 10.6.1
APP_DIR := transcendence_app

## Safe default target: show help
all: help

# ------------------------------
# Development setup
# ------------------------------
# DESCRIPTION: Sets up a local development environment for node.js | next.js | prisma running locally.
#   Only PostgreSQL database is running in Docker.

## Setup and start the dev environment: app (:3000) + Prisma Studio (:5555)
## Pass SKIP_SEED=1 to skip seeding: make dev SKIP_SEED=1
dev: check-node check-pnpm install-deps dev-env-link dev-db-up dev-migrate $(if $(SKIP_SEED),,dev-seed) dev-reset-generated
	@bash ./scripts/dev-run.sh "$(APP_DIR)" "$(COMPOSE_DEV_FILE)"

## Wipe dev DB data and reseed without touching the volume or containers
reset:
	@echo "🔄 Wiping dev DB data and reseeding..."
	@cd $(APP_DIR) && WIPE_DB=true pnpm exec prisma db seed
	@echo "✅ Dev DB reset complete"

## Wipe/reseed DB and run the full test suite
test:
	@$(COMPOSE_DEV) ps --status running -q db 2>/dev/null | grep -q . && DB_WAS_UP=1 || DB_WAS_UP=0; \
	$(COMPOSE_DEV) up -d db; \
	./scripts/wait-for-db.sh "$(COMPOSE_DEV_FILE)" db postgres 30; \
	./scripts/run-tests.sh "$(APP_DIR)"; EXIT=$$?; \
	[ "$$DB_WAS_UP" -eq 0 ] && $(COMPOSE_DEV) stop db || true; \
	exit $$EXIT

## Create a new migration — Usage: make migrate MIGRATION_NAME=<name>
migrate:
	@./scripts/migrate-create.sh "$(MIGRATION_NAME)" "$(APP_DIR)"

## Auto-fix formatting (prettier --write) then run TypeScript strict check
lint:
	@echo "🔍 Formatting and type-checking..."
	@cd $(APP_DIR) && pnpm format && pnpm typecheck
	@echo "✅ Lint complete"

# ------------------------------
# Private dev helpers (not shown in help)
# ------------------------------

## Check if correct Node.js version is installed
check-node:
	@./scripts/check-node.sh "$(NODE_VERSION)"

## Ensure project is installed with pnpm
check-pnpm:
	@./scripts/check-pnpm.sh "$(APP_DIR)"

## Install/update pnpm dependencies (handles new deps after git pull)
install-deps:
	@echo "📦 Installing dependencies..."
	# Use pnpm lockfile for deterministic installs across team and CI
	@cd $(APP_DIR) && pnpm install
	@echo "✅ Dependencies installed"

## Create .env symlink in app dir if missing (points to repo-root .env)
dev-env-link:
	@if [ ! -e "$(APP_DIR)/.env" ]; then \
		ln -s ../.env $(APP_DIR)/.env; \
		echo "🔗 Created $(APP_DIR)/.env -> ../.env"; \
	fi

## Start only the database container for dev workflow
dev-db-up:
	@echo "🚀 Starting database..."
	$(COMPOSE_DEV) up -d db
	@./scripts/wait-for-db.sh "$(COMPOSE_DEV_FILE)" db postgres 30

## Apply existing migrations for dev workflow (non-interactive)
dev-migrate:
	@echo "🔄 Applying existing Prisma migrations (deploy mode)..."
	# Keep `make dev` non-interactive by applying only committed migrations
	@cd $(APP_DIR) && pnpm exec prisma migrate deploy
	@echo "✅ Dev migrations applied"

## Seed the database (uses Prisma's official seeding command configured in package.json)
## Called by 'make dev', also runnable standalone to update seed data without reapplying migrations
dev-seed:
	@echo "🌱 Seeding database..."
	# Use local Prisma binary via pnpm to keep toolchain consistent
	@cd $(APP_DIR) && pnpm exec prisma db seed
	@echo "✅ Dev seed completed"

## Reset generated Next.js artifacts when previously created by root
dev-reset-generated:
	@./scripts/reset-generated.sh "$(APP_DIR)"

# ------------------------------
# Production setup
# ------------------------------
# DESCRIPTION: Builds and runs the app and database in Docker containers, simulating a production environment.

## Build and start the full production stack: TLS certs + app + DB + nginx + monitoring
prod: prod-certs
	@echo "🏗 Building and starting production containers..."
	$(COMPOSE_PROD) up -d --build
	@echo "🗺️  Generating container name map..."
	@./scripts/gen-container-map.sh
	@docker kill --signal=HUP prometheus >/dev/null 2>&1 || true
	@echo "✅ Production/evaluation environment running."
	@echo "➡ App URL:   https://localhost:8443 (HTTPS)"
	@echo "➡ Grafana:   https://localhost:8443/grafana (admin / see .env GRAFANA_ADMIN_PASSWORD)"
	@echo "Run 'make prod-seed' to populate the database with seed data"

## Seed the production database (explicit step — re-runnable)
prod-seed:
	@echo "🌱 Seeding database (prod container job)..."
	@$(COMPOSE_PROD) --profile tools run --rm -T seed
	@echo "✅ Prod seed done"

## Start Prisma Studio for the production database (Docker container, port 5555)
prod-studio:
	@echo "🧰 Starting Prisma Studio (prod tools)..."
	@$(COMPOSE_PROD) --profile tools up -d studio
	@echo "➡ Prisma Studio: http://localhost:5555"

## Stop all production containers
prod-down:
	$(COMPOSE_PROD) down
	$(COMPOSE_PROD) --profile tools down

## Generate self-signed TLS certificates (if not already present)
prod-certs:
	@./scripts/generate-certs.sh

# ------------------------------
# Cleanup
# ------------------------------

## [dev+prod] Stop all containers, volumes safe
clean:
	@$(COMPOSE_DEV) down --remove-orphans
	@$(COMPOSE_PROD) down --remove-orphans
	@echo "🧹 All containers stopped (volumes preserved)"

## [dev+prod] Remove all volumes from dev and prod stacks (data gone, images kept)
clean-volumes:
	@$(COMPOSE_DEV) down --remove-orphans -v
	@$(COMPOSE_PROD) down --remove-orphans -v
	@echo "🧹 Removed all containers and volumes"

## [dev+prod] Nuclear: remove containers, volumes, images, and node_modules
fclean:
	$(COMPOSE_DEV) down --remove-orphans --volumes --rmi local
	$(COMPOSE_PROD) down --remove-orphans --volumes --rmi local
	@rm -rf $(APP_DIR)/node_modules
	@docker builder prune -f
	@echo "🛑 Stopping processes on ports 3000, 3001 and 5555 (if any)..."
	@fuser -k 3000/tcp 3001/tcp 5555/tcp >/dev/null 2>&1 || true
	@echo "🧹 Full cleanup complete"

help: ## Show this help
	@./scripts/print-help.sh "$(firstword $(MAKEFILE_LIST))"

.PHONY: all help \
	dev reset test migrate lint \
	prod prod-seed prod-studio prod-down \
	clean clean-volumes fclean \
	check-node check-pnpm install-deps dev-env-link dev-db-up dev-migrate dev-seed dev-reset-generated \
	prod-certs
