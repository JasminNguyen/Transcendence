COMPOSE_DEV_FILE := ./docker/docker-compose.dev.yml
COMPOSE_DEV := docker compose -f $(COMPOSE_DEV_FILE)
COMPOSE_PROD_FILE := ./docker/docker-compose.prod.yml
COMPOSE_PROD := docker compose -f $(COMPOSE_PROD_FILE)
NODE_VERSION := 20.20
PNPM_VERSION := 10.6.1
APP_DIR := transcendence_app

## Safe default target: show help
all: help 

# ------------------------------
# Development setup
# ------------------------------
# DESCRIPTION: Sets up a local development environment for node.js | next.js | prisma running locally. 
#   Only PostgreSQL database is running in Docker.

## Prepare dev environment: DB in container + local app + migrations + seed
dev: check-node check-pnpm install-deps dev-db-up dev-migrate dev-seed
	@echo "✅ Dev environment ready!"
	@echo "Database is running in container on port 5432"
	@echo "Run 'pnpm dev' in $(APP_DIR) to start the app locally"

## Check if correct Node.js version is installed
check-node:
	@command -v node >/dev/null 2>&1 || \
	{ echo "❌ Node.js is not installed. Please install Node.js $(NODE_VERSION).x"; \
	exit 1; }
	@NODE_MAJOR=$$(node -v | cut -d'.' -f1,2 | sed 's/v//'); \
	if [ "$$NODE_MAJOR" != "$(NODE_VERSION)" ]; then \
		echo "❌ Wrong Node.js version. Required: $(NODE_VERSION).x, Found: $$(node -v)"; \
		exit 1; \
	fi
	@echo "✅ Node.js version Ok: $$(node -v)"

## Ensure project is installed with pnpm
check-pnpm:
	@if [ -f $(APP_DIR)/package-lock.json ] || [ -f $(APP_DIR)/yarn.lock ]; then \
		echo "❌ Detected package-lock.json (npm install was used)."; \
		echo ""; \
		echo "Please clean the project before using pnpm:"; \
		echo "  rm -rf $(APP_DIR)/node_modules $(APP_DIR)/package-lock.json"; \
		echo "  corepack enable"; \
		echo "  pnpm install"; \
		exit 1; \
	fi
	@echo "Setting up project..."
	@corepack enable
	@cd $(APP_DIR) && pnpm install
	@echo "✅ pnpm version: $$(pnpm -v)"

## Check if pnpm is installed, ensure correct version, and install dependencies
# check-pnpm:
# 	@command -v pnpm >/dev/null 2>&1 || \
# 	{ echo "❌ pnpm is not installed. If you have installed npm locally, first remove node_modules and package-lock.json 
# 	by running 'rm -rf node_modules package-lock.json', then \
# 	Run 'corepack enable && pnpm install'\
# 	(corepack to use package manager and get correct version)"; \
# 	exit 1; }
# 	@echo "Setting up project..."
# 	@corepack enable
# 	@pnpm install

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
	@echo "⏳ Waiting for database to accept connections..."
	@i=0; \
	until $(COMPOSE_DEV) exec -T db pg_isready -U postgres -q; do \
		i=$$((i+1)); \
		if [ $$i -ge 30 ]; then \
			echo "❌ Database did not become ready in time"; \
			exit 1; \
		fi; \
		sleep 1; \
	done
	@echo "✅ Database is ready"

## Apply migrations for dev workflow
dev-migrate: 
	@echo "🔄 Running Prisma migrations (dev mode)..."
	# Use local Prisma binary via pnpm to avoid global version drift
	@cd $(APP_DIR) && pnpm exec prisma migrate dev
	@echo "✅ Dev Migrations applied"

## Run Prisma Studio for dev (host). Runnable alone. 
## Best practice if you want to run both app and studio at the same time: open a second terminal and run 'make dev-pstudio' there.
dev-pstudio: 
	@echo "🧰 Starting Prisma Studio (dev, host)..."
	@echo "➡ Prisma Studio will open at: http://localhost:5555"
	# Use local Prisma binary via pnpm to avoid global version drift
	@cd $(APP_DIR) && pnpm exec prisma studio --port 5555

## Seed the database (uses Prisma's official seeding command configured in package.json)
## Called by 'make dev', also runnnable standalone if you just want to update seed data without reapplying migrations
dev-seed:
	@echo "🌱 Seeding database..."
	# Use local Prisma binary via pnpm to keep toolchain consistent
	@cd $(APP_DIR) && pnpm exec prisma db seed
	@echo "✅ Dev Seed completed"

## Stop dev containers (database)
dev-down:
	$(COMPOSE_DEV) down

## Alias for `dev-down`
dev-clean: dev-down

# runs the full dev setup (DB + migrations + seed) in one command
dev-run: dev dev-reset-generated
	@echo "▶ Starting Next.js locally (dev server)..."
	cd $(APP_DIR) && pnpm dev

## Reset generated Next.js artifacts when previously created by root
dev-reset-generated:
	@cd $(APP_DIR) && \
	if [ -e .next ] && [ ! -w .next ]; then \
		echo "⚠️  .next is not writable; moving it aside for current user"; \
		mv .next .next.root-owned.$$(date +%s); \
	fi
	@cd $(APP_DIR) && \
	if [ -e next-env.d.ts ] && [ ! -w next-env.d.ts ]; then \
		echo "⚠️  next-env.d.ts is not writable; recreating it for current user"; \
		rm -f next-env.d.ts; \
	fi

# ------------------------------
# Production setup
# ------------------------------
# DESCRIPTION: Builds and runs the app and database in Docker containers, simulating a production environment.

## Build and start production | evaluation services (app + db in containers)
prod-up: 
	@echo "🏗 Building and starting production containers..."
	$(COMPOSE_PROD) up -d --build db app

## Start Prisma Studio in production mode (optional tooling)
prod-studio: 
	@echo "🧰 Starting Prisma Studio (prod tools)..."
	@$(COMPOSE_PROD) --profile tools up -d studio
	@echo "➡ Prisma Studio: http://localhost:5555"

## Seed database in production mode (container job)
prod-seed: 
	@echo "🌱 Seeding database (prod container job)..."
	@$(COMPOSE_PROD) --profile tools run --rm seed
	@echo "✅ Prod seed done"

## Prod setup (app+db+studio+seed)
prod: set-mode-prod prod-up prod-studio prod-seed 
	@echo "✅ Production/evaluation environment running."
	@echo "➡ App URL: http://localhost:3000"

## Stop production containers
prod-down:
	$(COMPOSE_PROD) down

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
	@awk " \
	BEGIN { pending=\"\" } \
	/^[a-zA-Z0-9_.-]+:.*##/ { \
		target=\$$1; \
		sub(/:.*/, \"\", target); \
		desc=\$$0; \
		sub(/^.*##[ \t]*/, \"\", desc); \
		add(target, desc); \
		pending=\"\"; \
		next; \
	} \
	/^##[ \t]+/ { \
		if (pending == \"\") { \
			pending=\$$0; \
			sub(/^##[ \t]+/, \"\", pending); \
		} \
		next; \
	} \
	/^[a-zA-Z0-9_.-]+:[^=]*$$/ { \
		target=\$$1; \
		sub(/:.*/, \"\", target); \
		if (pending != \"\") { \
			add(target, pending); \
			pending=\"\"; \
		} \
	} \
	function add(t, d, g) { \
		if (t == \"all\" || t == \"help\") g = \"General\"; \
		else if (t ~ /^(dev|check-node|check-pnpm|check-tools|install-deps)/) g = \"Development\"; \
		else if (t ~ /^prod/) g = \"Production\"; \
		else g = \"Cleanup\"; \
		n[g]++; \
		tg[g, n[g]] = t; \
		ds[g, n[g]] = d; \
	} \
	END { \
		print \"\"; \
		print \"General:\"; \
		for (i = 1; i <= n[\"General\"]; i++) printf \"  %-15s %s\\n\", tg[\"General\", i], ds[\"General\", i]; \
		print \"\"; \
		print \"Development:\"; \
		for (i = 1; i <= n[\"Development\"]; i++) printf \"  %-15s %s\\n\", tg[\"Development\", i], ds[\"Development\", i]; \
		print \"\"; \
		print \"Production:\"; \
		for (i = 1; i <= n[\"Production\"]; i++) printf \"  %-15s %s\\n\", tg[\"Production\", i], ds[\"Production\", i]; \
		print \"\"; \
		print \"Cleanup:\"; \
		for (i = 1; i <= n[\"Cleanup\"]; i++) printf \"  %-15s %s\\n\", tg[\"Cleanup\", i], ds[\"Cleanup\", i]; \
	}" $(MAKEFILE_LIST)

.PHONY: all help \
	dev check-node check-pnpm check-tools install-deps dev-db-up dev-migrate dev-pstudio dev-seed dev-down dev-clean dev-run dev-reset-generated \
	prod-up prod-studio prod-seed prod prod-down prod-clean \
	seed clean-node clean-db fclean purge purge-system re
