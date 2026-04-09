COMPOSE_DEV_FILE := ./docker/docker-compose.dev.yml
COMPOSE_DEV := docker compose -f $(COMPOSE_DEV_FILE)
COMPOSE_PROD_FILE := ./docker/docker-compose.prod.yml
COMPOSE_PROD := docker compose -f $(COMPOSE_PROD_FILE)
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


## Runs the full dev setup (DB + migrations + seed) in one command
dev-run: dev dev-reset-generated
	@echo "▶ Starting Next.js locally (dev server)..."
	cd $(APP_DIR) && pnpm dev

## Runs full dev setup and starts Next.js + Prisma Studio in one terminal
dev-run-pstudio: dev dev-reset-generated
	@echo "▶ Starting Next.js + Prisma Studio locally..."
	@echo "➡ Next.js: http://localhost:3000 | Prisma Studio: http://localhost:5555"
	@cd $(APP_DIR) || exit $$?; \
		pnpm exec prisma studio --port 5555 --browser none & \
		STUDIO_PID=$$!; \
		trap 'kill $$STUDIO_PID 2>/dev/null || true' INT TERM EXIT; \
		pnpm dev; \
		STATUS=$$?; \
		kill $$STUDIO_PID 2>/dev/null || true; \
		wait $$STUDIO_PID 2>/dev/null || true; \
		exit $$STATUS

## Create .env symlink in app dir if missing (points to repo-root .env)
dev-env-link:
	@if [ ! -e "$(APP_DIR)/.env" ]; then \
		ln -s ../.env $(APP_DIR)/.env; \
		echo "🔗 Created $(APP_DIR)/.env -> ../.env"; \
	fi

## Prepare dev environment: DB in container + local app + migrations + seed
dev: check-node check-pnpm install-deps dev-env-link dev-db-up dev-migrate dev-seed
	@echo "✅ Dev environment ready!"
	@echo "Database is running in container on port 5432"
	@echo "Run 'pnpm dev' in $(APP_DIR) to start the app locally"

## Check if correct Node.js version is installed
check-node:
	@./scripts/check-node.sh "$(NODE_VERSION)"

## Ensure project is installed with pnpm
check-pnpm:
	@./scripts/check-pnpm.sh "$(APP_DIR)"

## Run all local toolchain checks
check-tools: check-node check-pnpm
	@echo "✅ Toolchain checks passed"

## Install/update pnpm dependencies (handles new deps after git pull)
install-deps:
	@echo "📦 Installing dependencies..."
	# Use pnpm lockfile for deterministic installs across team and CI
	@cd $(APP_DIR) && pnpm install
	@echo "✅ Dependencies installed"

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
## Create a new migration explicitly (interactive authoring command)
## Usage: make dev-migrate-create MIGRATION_NAME=add_user_profile
dev-migrate-create:
	@./scripts/migrate-create.sh "$(MIGRATION_NAME)" "$(APP_DIR)"

## Run Prisma Studio for dev (host). Runnable alone. 
## Keep this target for Studio-only usage.
## If you want app + Studio in one terminal, use: make dev-run-pstudio
dev-pstudio: 
	@echo "🧰 Starting Prisma Studio (dev, host)..."
	@echo "➡ Prisma Studio available at: http://localhost:5555"
	# Use local Prisma binary via pnpm to avoid global version drift
	@cd $(APP_DIR) && pnpm exec prisma studio --port 5555 --browser none

## Seed the database (uses Prisma's official seeding command configured in package.json)
## Called by 'make dev', also runnable standalone if you just want to update seed data without reapplying migrations
dev-seed:
	@echo "🌱 Seeding database..."
	# Use local Prisma binary via pnpm to keep toolchain consistent
	@cd $(APP_DIR) && pnpm exec prisma db seed
	@echo "✅ Dev Seed completed"

## Stop dev containers (database)
dev-down:
	$(COMPOSE_DEV) down

## Reset generated Next.js artifacts when previously created by root
dev-reset-generated:
	@./scripts/reset-generated.sh "$(APP_DIR)"

## run the suite of tests
dev-test: dev-db-up
	@./scripts/run-tests.sh "$(APP_DIR)"

# ------------------------------
# Production setup
# ------------------------------
# DESCRIPTION: Builds and runs the app and database in Docker containers, simulating a production environment.

## Generate self-signed TLS certificates (if not already present)
prod-certs:
	@./scripts/generate-certs.sh

## Build and start production | evaluation services (app + db + nginx + monitoring)
prod-up: prod-certs
	@echo "🏗 Building and starting production containers..."
	$(COMPOSE_PROD) up -d --build

## Start Prisma Studio in production mode (optional tooling)
prod-studio:
	@echo "🧰 Starting Prisma Studio (prod tools)..."
	@$(COMPOSE_PROD) --profile tools up -d studio
	@echo "➡ Prisma Studio: http://localhost:5555"

## Seed database in production mode (container job)
prod-seed:
	@echo "🌱 Seeding database (prod container job)..."
	@$(COMPOSE_PROD) --profile tools run --rm -T seed
	@echo "✅ Prod seed done"

## Prod setup (app+db+nginx+monitoring)
prod: prod-up
	@echo "✅ Production/evaluation environment running."
	@echo "➡ App URL:   https://localhost (HTTPS)"
	@echo "➡ Grafana:   https://localhost/grafana (admin / see .env GRAFANA_ADMIN_PASSWORD)"

## Stop production containers
prod-down:
	$(COMPOSE_PROD) down
	$(COMPOSE_PROD) --profile tools down

## Alias for `prod-down`
prod-clean: prod-down 


# ------------------------------
# Cleanup commands
# ------------------------------

## Stop dev containers and remove orphans
clean-dev:
	@$(COMPOSE_DEV) down --remove-orphans
	@echo "🧹 Cleaned dev compose resources"

## Stop prod containers and remove orphans
clean-prod:
	@$(COMPOSE_PROD) down --remove-orphans
	@echo "🧹 Cleaned prod compose resources"

## Stop both dev and prod compose stacks
clean: clean-dev clean-prod

## Remove node_modules to force a clean dependency install
clean-node: 
	@rm -rf transcendence_app/node_modules
	@echo "🧹 Removed node_modules"

## Stop containers and remove volumes (resets DB data!)
clean-db: 
	@$(COMPOSE_DEV) down --remove-orphans -v
	@$(COMPOSE_PROD) down --remove-orphans -v
	@echo "🧹 Removed dev+prod containers and compose volumes"

## Removes containers, networks, images
fclean: 
	$(COMPOSE_DEV) down --remove-orphans --rmi local
	$(COMPOSE_PROD) down --remove-orphans --rmi local
	@echo "🛑 Stopping processes on ports 3000 and 3001 (if any)..."
	@fuser -k 3000/tcp 3001/tcp >/dev/null 2>&1 || true

## "Factory reset" for this repo:
## - removes containers/networks
## - removes compose volumes (if any)
## - removes project-built images
fcleanvolumes: ## Factory reset: remove containers, networks, volumes, and project-built images
	$(COMPOSE_DEV) down --remove-orphans --volumes --rmi local
	$(COMPOSE_PROD) down --remove-orphans --volumes --rmi local

## WARNING: This still impacts your Docker installation (builder cache),
## but avoids nuking unrelated images/volumes like `docker system prune -a --volumes`.
purge: fclean ## Prune Docker builder cache
	docker builder prune -f

## Full Docker cleanup (global):
# - removes all stopped containers, unused networks, dangling & unused images
# - removes unused volumes
# - removes build cache
purge-system: ## Aggressive Docker cleanup: prune unused images, volumes, networks, and build cache
	docker system prune -a --volumes -f
	docker builder prune -af

## Factory reset and start production setup
prod-re: fclean prod


help: ## Show this help
	@./scripts/print-help.sh "$(firstword $(MAKEFILE_LIST))"

.PHONY: all help \
	dev check-node check-pnpm check-tools install-deps dev-env-link dev-db-up dev-migrate dev-migrate-create dev-pstudio dev-seed dev-down dev-clean dev-run dev-run-pstudio dev-reset-generated \
	prod-certs prod-up prod-studio prod-seed prod prod-down prod-clean \
	seed test clean-dev clean-prod clean clean-node clean-db fclean purge purge-system re
