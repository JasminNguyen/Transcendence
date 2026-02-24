COMPOSE_FILE := ./docker-compose.yml
COMPOSE := docker compose -f $(COMPOSE_FILE)
NODE_VERSION := 20

all: prod ## Alias for `prod`

# ------------------------------
# Development setup
# ------------------------------
dev: check-node install-deps seed-db ## Run dev setup: DB in container + local app
	@echo "✅ Dev environment ready!"
	@echo "Database is running in container on port 5432"
	@echo "Run 'npm run dev' in transcendence_app/ to start the app locally"

check-node: ## Check if correct Node.js version is installed
	@command -v node >/dev/null 2>&1 || { echo "❌ Node.js is not installed. Please install Node.js $(NODE_VERSION).x"; exit 1; }
	@NODE_MAJOR=$$(node -v | cut -d'.' -f1 | sed 's/v//'); \
	if [ "$$NODE_MAJOR" != "$(NODE_VERSION)" ]; then \
		echo "❌ Wrong Node.js version. Required: $(NODE_VERSION).x, Found: $$(node -v)"; \
		exit 1; \
	fi
	@echo "✅ Node.js version check passed: $$(node -v)"

install-deps: ## Install npm dependencies
	@echo "📦 Installing dependencies..."
	@cd transcendence_app && npm install
	@echo "✅ Dependencies installed"

seed-db: ## Start database and run seed locally
	@echo "🚀 Starting database..."
	$(COMPOSE) up -d db
	@echo "⏳ Waiting for database to be ready..."
	@timeout 30 sh -c 'until docker compose exec -T db pg_isready -U postgres -q; do sleep 1; done' || (echo "❌ Database failed to start" && exit 1)
	@echo "🔄 Running migrations..."
	@cd transcendence_app && npx prisma migrate deploy
	@echo "🌱 Seeding database..."
	@cd transcendence_app && node prisma/seed.mjs
	@echo "✅ Database seeded"

dev-down: ## Stop dev setup (database)
	$(COMPOSE) down

dev-clean: dev-down ## Alias for `dev-down`

# ------------------------------
# Production setup
# ------------------------------
prod: ## Build and start production services (app + db in containers)
	$(COMPOSE) up -d --build db app

prod-down: ## Stop production services
	$(COMPOSE) down

prod-clean: prod-down ## Alias for `prod-down`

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
down: ## Stop all services
	$(COMPOSE) down --remove-orphans

clean: down ## Alias for `down`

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

re: fclean prod ## Factory reset and start production setup

help: ## Show this help
	@printf "Usage: make <target>\n\nTargets:\n"
	@awk 'BEGIN {FS=":.*##"} /^[a-zA-Z0-9_-]+:.*##/ {gsub(/^[ \t]+/, "", $$2); printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.PHONY: all dev check-node install-deps seed-db dev-down dev-clean prod prod-down prod-clean seed down clean fclean purge purge-system re help
