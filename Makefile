COMPOSE_DEV_FILE := ./docker/docker-compose.dev.yml
COMPOSE_DEV := docker compose -f $(COMPOSE_DEV_FILE)
COMPOSE_PROD_FILE := ./docker/docker-compose.prod.yml
COMPOSE_PROD := docker compose -f $(COMPOSE_PROD_FILE)
NODE_VERSION := 20.19
PNPM_VERSION := 10.6.1
APP_DIR := transcendence_app

all: help

# ==============================
# Development
# ==============================

## Start dev: DB + migrations + seed + Next.js + Prisma Studio
dev: check-node check-pnpm install-deps dev-env-link dev-db-up dev-migrate dev-seed dev-reset-generated
	@echo "▶ Starting Next.js + Prisma Studio locally..."
	@echo "➡ Next.js: http://localhost:3000 | Prisma Studio: http://localhost:5555"
	@cd $(APP_DIR) || exit $$?; \
		pnpm exec prisma studio --port 5555 --browser none & \
		STUDIO_PID=$$!; \
		trap 'kill $$STUDIO_PID 2>/dev/null || true; $(MAKE) --no-print-directory dev-db-stop' INT TERM EXIT; \
		pnpm dev; \
		STATUS=$$?; \
		kill $$STUDIO_PID 2>/dev/null || true; \
		wait $$STUDIO_PID 2>/dev/null || true; \
		exit $$STATUS

## Run the test suite
test: check-node check-pnpm install-deps dev-db-up dev-migrate
	@set +e; \
		./scripts/run-tests.sh "$(APP_DIR)"; \
		STATUS=$$?; \
		set -e; \
		$(MAKE) --no-print-directory dev-db-stop; \
		exit $$STATUS

## Create a new migration: make migrate MIGRATION_NAME=<name>
migrate:
	@./scripts/migrate-create.sh "$(MIGRATION_NAME)" "$(APP_DIR)"

## Run typecheck + auto-format
lint:
	@echo "🔍 Type checking..."
	@cd $(APP_DIR) && pnpm exec tsc --noEmit
	@echo "✅ Type check passed"
	@echo "✨ Formatting..."
	@cd $(APP_DIR) && pnpm exec prettier --write .
	@echo "✅ Formatting done"
# 	@echo "🔧 Linting..."
# 	@cd $(APP_DIR) && pnpm exec eslint . --fix
# 	@echo "✅ Linting done"

## Check typecheck + format
lint-check:
	@echo "🔍 Type checking..."
	@cd $(APP_DIR) && pnpm exec tsc --noEmit
	@echo "✅ Type check passed"
	@echo "🔎 Format checking..."
	@cd $(APP_DIR) && pnpm exec prettier --check .
	@echo "✅ Format check passed"
# 	@echo "🔎 Linting..."
# 	@cd $(APP_DIR) && pnpm exec eslint .
# 	@echo "✅ Lint check passed"

# ==============================
# Production
# ==============================

## Build and start production stack (app + DB in containers)
prod: prod-up
	@echo "✅ Production environment running."
	@echo "➡ App: http://localhost:3000"

## Start Prisma Studio against prod DB (requires: make prod)
prod-studio:
	@echo "🧰 Starting Prisma Studio (prod)..."
	@$(COMPOSE_PROD) --profile tools up -d studio
	@echo "➡ Prisma Studio: http://localhost:5555"

## Seed the prod database (requires: make prod)
prod-seed:
	@echo "🌱 Seeding prod database..."
	@$(COMPOSE_PROD) --profile tools run --rm -T seed
	@echo "✅ Prod seed done"

# ==============================
# Cleanup
# ==============================

## Stop all containers, preserve data
down:
	@$(COMPOSE_DEV) down --remove-orphans
	@$(COMPOSE_PROD) down --remove-orphans
	@$(COMPOSE_PROD) --profile tools down --remove-orphans
	@if [ -e "$(APP_DIR)/.next/dev/lock" ]; then \
		fuser -k "$(APP_DIR)/.next/dev/lock" >/dev/null 2>&1 || true; \
	fi
	@echo "🛑 Containers and local Next.js dev process stopped"

## Stop all + remove containers/images (volumes preserved)
clean:
	@$(COMPOSE_DEV) down --remove-orphans --rmi local
	@$(COMPOSE_PROD) down --remove-orphans --rmi local
	@$(COMPOSE_PROD) --profile tools down --remove-orphans --rmi local
	@rm -rf $(APP_DIR)/node_modules
	@echo "🧹 Containers, images, node_modules removed (volumes kept)"

## Factory reset: remove containers, images, and volumes
fclean:
	@$(COMPOSE_DEV) down --remove-orphans --volumes --rmi local
	@$(COMPOSE_PROD) down --remove-orphans --volumes --rmi local
	@$(COMPOSE_PROD) --profile tools down --remove-orphans --volumes --rmi local
	@rm -rf $(APP_DIR)/node_modules
	@fuser -k 3000/tcp 3001/tcp >/dev/null 2>&1 || true
	@echo "🛑 Full reset done (containers, images, volumes removed)"

## Show this help
help:
	@./scripts/print-help.sh "$(firstword $(MAKEFILE_LIST))"

# ==============================
# Private helpers
# ==============================

check-node:
	@./scripts/check-node.sh "$(NODE_VERSION)"

check-pnpm:
	@./scripts/check-pnpm.sh "$(APP_DIR)"

install-deps:
	@echo "📦 Installing dependencies..."
	@cd $(APP_DIR) && pnpm install
	@echo "✅ Dependencies installed"

dev-env-link:
	@if [ ! -e "$(APP_DIR)/.env" ]; then \
		ln -s ../.env $(APP_DIR)/.env; \
		echo "🔗 Created $(APP_DIR)/.env -> ../.env"; \
	fi

dev-db-up:
	@echo "🚀 Starting database..."
	$(COMPOSE_DEV) up -d db
	@./scripts/wait-for-db.sh "$(COMPOSE_DEV_FILE)" db postgres 30

dev-db-stop:
	@echo "🛑 Stopping dev database..."
	@$(COMPOSE_DEV) stop db >/dev/null
	@echo "✅ Dev database stopped"

dev-migrate:
	@echo "🔄 Applying migrations..."
	@cd $(APP_DIR) && pnpm exec prisma migrate deploy
	@echo "✅ Migrations applied"

dev-seed:
	@echo "🌱 Seeding database..."
	@cd $(APP_DIR) && pnpm exec prisma db seed
	@echo "✅ Seed complete"

dev-reset-generated:
	@./scripts/reset-generated.sh "$(APP_DIR)"

prod-up:
	@echo "🏗 Building and starting production containers..."
	$(COMPOSE_PROD) up -d --build --wait db app

.PHONY: all help \
	dev test migrate lint lint-check \
	prod prod-studio prod-seed \
	down clean fclean \
	check-node check-pnpm install-deps dev-env-link dev-db-up dev-db-stop dev-migrate dev-seed dev-reset-generated prod-up
