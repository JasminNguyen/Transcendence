COMPOSE_FILE := ./docker-compose.yml
COMPOSE := docker compose -f $(COMPOSE_FILE)
NODE_VERSION := 20.20

all: help ## Default target: show help

# ------------------------------
# Development setup
# ------------------------------
# DESCRIPTION: Sets up a local development environment for node.js | next.js | prisma running locally. 
#   Only PostgreSQL database is running in Docker.

## Prepare dev environment: DB in container + local app + migrations + seed
dev: check-node install-deps dev-db-up migrate-dev seed-dev
	@echo "✅ Dev environment ready!"
	@echo "Database is running in container on port 5432"
	@echo "Run 'npm run dev' in transcendence_app/ to start the app locally"

## Check if correct Node.js version is installed
check-node:
	@command -v node >/dev/null 2>&1 || 
	{ echo "❌ Node.js is not installed. Please install Node.js $(NODE_VERSION).x"; 
	exit 1; }
	@NODE_MAJOR=$$(node -v | cut -d'.' -f1 | sed 's/v//'); \
	if [ "$$NODE_MAJOR" != "$(NODE_VERSION)" ]; then \
		echo "❌ Wrong Node.js version. Required: $(NODE_VERSION).x, Found: $$(node -v)"; \
		exit 1; \
	fi
	@echo "✅ Node.js version Ok: $$(node -v)"

## Install/update npm dependencies (handles new deps after git pull)
install-deps:
	@echo "📦 Installing dependencies..."
	@cd transcendence_app && npm install
	@echo "✅ Dependencies installed"

## Start only the database container for dev workflow
dev-db-up: 
	@echo "🚀 Starting database..."
	$(COMPOSE) up -d db
	@echo "⏳ Waiting for database to accept connections..."
	@i=0; \
	until $(COMPOSE) exec -T db pg_isready -U postgres -q; do \
		i=$$((i+1)); \
		if [ $$i -ge 30 ]; then \
			echo "❌ Database did not become ready in time"; \
			exit 1; \
		fi; \
		sleep 1; \
	done
	@echo "✅ Database is ready"

## Apply migrations for dev workflow
migrate-dev: 
	@echo "🔄 Running Prisma migrations (dev mode)..."
	@cd transcendence_app && npx prisma migrate dev
	@echo "✅ Migrations applied"

## Seed the database (uses Prisma's official seeding command if configured)
seed-dev:
	@echo "🌱 Seeding database..."
	@cd transcendence_app && npx prisma db seed
	@echo "✅ Seed completed"

## Stop dev containers (database)
dev-down:
	$(COMPOSE) down

## Alias for `dev-down`
dev-clean: dev-down

# runs the full dev setup (DB + migrations + seed) in one command
devrun: dev
	cd transcendence_app && npm run dev


# ------------------------------
# Production setup
# ------------------------------
# DESCRIPTION: Builds and runs the app and database in Docker containers, simulating a production environment.

## Build and start production services (app + db in containers)
prod:
	$(COMPOSE) up -d --build db app

## Stop production containers
prod-down:
	$(COMPOSE) down

## Alias for `prod-down`
prod-clean: prod-down 


# ------------------------------
# Seed command
# ------------------------------
seed: ## Run seed only (updates database, avoids duplicates)
	@echo "🌱 Running seed..."
	$(COMPOSE) --profile seed run --rm seed
	@echo "✅ Seed completed"

# ------------------------------
# Cleanup commands
# ------------------------------

## Remove node_modules to force a clean dependency install
clean-node: 
	@rm -rf transcendence_app/node_modules
	@echo "🧹 Removed node_modules"

## Stop containers and remove volumes (resets DB data!)
clean-db: 
	@$(COMPOSE) down -v
	@echo "🧹 Removed containers and volumes"

# "Factory reset" for this repo:
# - removes containers/networks
# - removes compose volumes (if any)
# - removes project-built images
fclean: ## Factory reset: remove containers, networks, volumes, and project-built images
	$(COMPOSE) down --remove-orphans --volumes --rmi local

# WARNING: This still impacts your Docker installation (builder cache),
# but avoids nuking unrelated images/volumes like `docker system prune -a --volumes`.
purge: fclean ## Prune Docker builder cache
	docker builder prune -f

# Full Docker cleanup (global):
# - removes all stopped containers, unused networks, dangling & unused images
# - removes unused volumes
# - removes build cache
purge-system: ## Aggressive Docker cleanup: prune unused images, volumes, networks, and build cache
	docker system prune -a --volumes -f
	docker builder prune -af

## Factory reset and start production setup
re: fclean prod

## Show this help
help: 
	@printf "Usage: make <target>\n\nTargets:\n"
	@awk 'BEGIN {FS=":.*##"} /^[a-zA-Z0-9_-]+:.*##/ {gsub(/^[ \t]+/, "", $$2); printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.PHONY: all dev check-node install-deps seed-db dev-down dev-clean prod prod-down prod-clean seed down clean fclean purge purge-system re help
