COMPOSE_FILE := ./docker-compose.yml
COMPOSE := docker compose -f $(COMPOSE_FILE)

all: up ## Alias for `up`

up: ## Build and start services
	$(COMPOSE) down --remove-orphans 2>/dev/null || true
	$(COMPOSE) up -d --build --wait

down: ## Stop and remove services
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

re: fclean all ## Factory reset and start

test: ## run the suite of tests 
	docker exec -it node_container sh -c "npm run test:all"

seed: 
	docker compose exec app sh -lc "npx prisma db seed"

help: ## Show this help
	@printf "Usage: make <target>\n\nTargets:\n"
	@awk 'BEGIN {FS=":.*##"} /^[a-zA-Z0-9_-]+:.*##/ {gsub(/^[ \t]+/, "", $$2); printf "  %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.PHONY: all up down clean fclean purge purge-system re help test seed
