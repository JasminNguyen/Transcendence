COMPOSE_FILE := ./docker-compose.yml
COMPOSE := docker compose -f $(COMPOSE_FILE)

all: up ## Alias for `up`

up: ## Build and start services
	$(COMPOSE) up -d --build

down: ## Stop and remove services
	$(COMPOSE) down --remove-orphans

clean: down ## Alias for `down`

# "Factory reset" for this repo:
# - removes containers/networks
# - removes compose volumes (if any)
# - removes project-built images
# - wipes bind-mounted WordPress files under ./srcs/web
fclean: ## Factory reset: remove volumes/images and wipe ./srcs/web
	$(COMPOSE) down --remove-orphans --volumes --rmi local
	rm -rf ./srcs/web
	mkdir -p ./srcs/web

# WARNING: This still impacts your Docker installation (builder cache),
# but avoids nuking unrelated images/volumes like `docker system prune -a --volumes`.
purge: fclean ## Prune Docker builder cache
	docker builder prune -f

re: fclean all ## Factory reset and start

help: ## Show this help
	@printf "Usage: make <target>\n\nTargets:\n"
	@awk 'BEGIN {FS=":.*##"} /^[a-zA-Z0-9_-]+:.*##/ {gsub(/^[ \t]+/, "", $$2); printf "  %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.PHONY: all up down clean fclean purge re help
