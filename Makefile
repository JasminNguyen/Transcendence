COMPOSE_DEV_FILE := ./docker/docker-compose.dev.yml
COMPOSE_DEV := docker compose -f $(COMPOSE_DEV_FILE)
COMPOSE_PROD_FILE := ./docker/docker-compose.prod.yml
COMPOSE_PROD := docker compose -f $(COMPOSE_PROD_FILE)
NODE_VERSION := 20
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
	@NODE_MAJOR=$$(node -v | cut -d'.' -f1 | sed 's/v//'); \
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
	@command -v pnpm >/dev/null 2>&1 || \
	{ echo "❌ pnpm is not installed. Run 'corepack enable' to install/activate pnpm."; \
	exit 1; }
	@corepack enable
	@cd $(APP_DIR) && pnpm -v >/dev/null
	@echo "✅ pnpm version: $$(pnpm -v)"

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

# Apply existing migrations for dev workflow (non-interactive)
dev-migrate: 
	@echo "🔄 Applying existing Prisma migrations (deploy mode)..."
	# Keep `make dev` non-interactive by applying only committed migrations
	@cd $(APP_DIR) && pnpm exec prisma migrate deploy
	@echo "✅ Dev migrations applied"

## Create a new migration explicitly (interactive authoring command)
## Usage: make dev-migrate-create MIGRATION_NAME=add_user_profile
dev-migrate-create:
	@if [ -z "$(MIGRATION_NAME)" ]; then \
		echo "❌ MIGRATION_NAME is required"; \
		echo "Usage: make dev-migrate-create MIGRATION_NAME=<migration_name>"; \
		exit 1; \
	fi
	@echo "🛠 Creating Prisma migration: $(MIGRATION_NAME)"
	# Use local Prisma binary via pnpm to avoid global version drift
	@cd $(APP_DIR) && pnpm exec prisma migrate dev --name "$(MIGRATION_NAME)"
	@echo "✅ Migration created"

## Run Prisma Studio for dev (host). Runnable alone. 
## Best practice if you want to run both app and studio at the same time: open a second terminal and run 'make dev-pstudio' there.
dev-pstudio: 
	@echo "🧰 Starting Prisma Studio (dev, host)..."
	@echo "➡ Prisma Studio will open at: http://localhost:5555"
	# Use local Prisma binary via pnpm to avoid global version drift
	@cd $(APP_DIR) && pnpm exec prisma studio --port 5555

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

## Alias for `dev-down`
dev-clean: dev-down

## Runs the full dev setup (DB + migrations + seed) in one command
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
	@$(COMPOSE_PROD) --profile tools run --rm -T seed
	@echo "✅ Prod seed done"

## Prod setup (app+db+studio+seed)
prod: prod-up 
	@echo "✅ Production/evaluation environment running."
	@echo "➡ App URL: http://localhost:3000"

## Stop production containers
prod-down:
	$(COMPOSE_PROD) down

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

# "Factory reset" for this repo:
# - removes containers/networks
# - removes compose volumes (if any)
# - removes project-built images
fclean: ## Factory reset: remove containers, networks, volumes, and project-built images
	$(COMPOSE_DEV) down --remove-orphans --volumes --rmi local
	$(COMPOSE_PROD) down --remove-orphans --volumes --rmi local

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
test: ## run the suite of tests 
# Keep IDs deterministic for tests asserting exact seeded IDs (e.g. recipe id 1..5).
# 	docker exec -it node_container sh -c "pnpm run test:all"
	cd transcendence_app && WIPE_DB=true pnpm exec prisma db seed && pnpm run test:all

help: ## Show this help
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
	dev check-node check-pnpm check-tools install-deps dev-db-up dev-migrate dev-migrate-create dev-pstudio dev-seed dev-down dev-clean dev-run dev-reset-generated \
	prod-up prod-studio prod-seed prod prod-down prod-clean \
	seed test clean-dev clean-prod clean clean-node clean-db fclean purge purge-system re
