# Setup Guide

## Design Principles

### Development Environment

Next.js runs directly on your **host machine** (fast hot-reload, no container overhead). Only PostgreSQL runs in Docker. `DATABASE_URL` must point to `@localhost` so the host process can reach the containerised database.

### Production Environment

Everything runs in Docker: Next.js app, PostgreSQL, nginx (TLS termination), Prometheus, and Grafana. nginx auto-generates a self-signed TLS certificate on first start. `DATABASE_URL` is **ignored** by `make prod` — the compose file derives the connection string from `POSTGRES_PASSWORD` internally, so the hostname is `@db` (Docker's internal network name).

---

## Prerequisites

| Tool | Required version | Install |
|------|-----------------|---------|
| Node.js | **20.19** (exact) | [nodejs.org](https://nodejs.org) or `nvm install 20.19` |
| pnpm | **10.6.1** | `npm install -g pnpm@10.6.1` |
| Docker + Compose v2 | Any recent version | [docs.docker.com](https://docs.docker.com/get-docker/) |
| GNU Make | Any | Pre-installed on Linux/macOS |

`make dev` checks Node and pnpm versions at startup and exits early with a clear message if they are wrong.

---

## Environment Variables

```bash
cp .env.example .env
```

Open `.env` and fill in the secrets — values are in `CREDENTIALS.md` (gitignored, shared via Slack).

Key variables:

| Variable | Notes |
|----------|-------|
| `POSTGRES_PASSWORD` | DB password used by both dev and prod containers |
| `DATABASE_URL` | Dev only — must use `@localhost`. Ignored by `make prod`. Password must match `POSTGRES_PASSWORD`. |
| `EMAIL_USER` / `EMAIL_PASS` | Gmail App Password (not your Google account password) |
| `OPENAI_API_KEY` | Required for AI recipe drafts and image generation |
| `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` | Grafana login (prod only) |

`DATABASE_URL` and `POSTGRES_PASSWORD` must stay in sync: the password segment in `DATABASE_URL` must match `POSTGRES_PASSWORD`.

---

## Development Setup

### First-Time Setup

```bash
git clone <repo-url>
cd <repo-folder>
cp .env.example .env
# fill in values from CREDENTIALS.md
make dev
```

`make dev` handles everything: dependency install, DB container start, migrations, seed, and Next.js server start.

### Daily Workflow

```bash
make dev             # start DB + app (re-runs migrations and seed)
make dev SKIP_SEED=1 # skip seed — use this when data already exists
```

Seed data is required for the demo content: without it, the landing page has no recipes to display and profile forms have no dietary preferences to choose from. In dev, `make dev` seeds automatically unless `SKIP_SEED=1` is passed.

### Available Commands

```bash
make dev                            # Setup + start app (localhost:3000) + Prisma Studio (localhost:5555)
make dev SKIP_SEED=1                # Same, but skip the seed step (useful when data already exists)
make reset                          # Wipe dev DB data + reseed (no volume/container changes)
make test                           # Wipe/reseed DB + run full test suite; stops DB after unless it was already running
make migrate MIGRATION_NAME=<name>  # Create a named migration
make lint                           # Auto-fix formatting + TypeScript strict check
make clean                          # Stop dev containers, keep volumes (data safe)
make clean-volumes                  # Stop all containers + remove volumes
make fclean                         # Nuclear: containers + volumes + images + node_modules
```

### Prisma Studio

Prisma Studio starts automatically alongside the dev server at [http://localhost:5555](http://localhost:5555). It gives a visual interface to browse and edit the database during development.

---

## Production Setup

### Running the Full Stack

Requires only `.env` to be present — no server config needed beyond that.

```bash
make prod       # Generate TLS certs + build + start full prod stack (https://localhost:8443)
make prod-seed  # Seed the production database (optional, re-runnable)
```

Seed data is required for the demo content in production too: run `make prod-seed` after `make prod` to populate the recipes shown on the landing page and the dietary preferences used by profile forms.

**Compliance scope (HTTPS):** external access in production/evaluation must go through `https://localhost:8443` (and `https://localhost:8443/grafana`). Unencrypted traffic is allowed only on internal Docker networking between backend services (for example nginx -> app, app -> db, exporters -> targets). Optional tools endpoints that use plain HTTP (for example Prisma Studio on `:5555`) are for local/dev tooling and are not part of the external production entrypoint.

App is available at **https://localhost:8443**. The TLS certificate is self-signed — browsers will show a security warning. Click "Advanced → Proceed" (or equivalent).

Grafana is available at **https://localhost:8443/grafana** (credentials from `.env`).

### Available Commands

```bash
make prod          # Generate TLS certs + build + start full prod stack (https://localhost:8443)
make prod-seed     # Seed the production database (explicit step, re-runnable)
make prod-studio   # Start Prisma Studio as Docker container (localhost:5555)
make prod-down     # Stop all production containers
```

> For a global Docker cleanup (unused images, volumes, and build cache across all projects), run
> `docker system prune -a --volumes -f` manually — this is intentionally not a Make target.

---

## Port Configuration

| Port | Service | Environment |
|------|---------|-------------|
| 3000 | Next.js dev server | Dev only |
| 5432 | PostgreSQL (exposed to host) | Dev only |
| 5555 | Prisma Studio | Both (dev: auto; prod: `make prod-studio`) |
| 8080 | nginx HTTP → redirects to HTTPS | Prod |
| 8443 | nginx HTTPS — app + `/grafana` | Prod |
| 9090 | Prometheus | Prod |

---

## Troubleshooting

**`make dev` fails on Node version check**
Install the exact required version: `nvm install 20.19 && nvm use 20.19`.

**`make dev` fails on pnpm version check**
Run `npm install -g pnpm@10.6.1` then retry.

**DB connection refused on `make dev`**
The DB container may still be starting. `make dev` waits for it automatically; if it times out, run `docker ps` to check the container state and `docker logs <container>` for errors. Check that `POSTGRES_PASSWORD` in `.env` is set.

**`DATABASE_URL` mismatch error**
Ensure the password in `DATABASE_URL` matches `POSTGRES_PASSWORD` exactly. The `.env.example` comments show the relationship.

**Prod TLS errors (certificate not found)**
`make prod` calls `make prod-certs` automatically. If certs are missing run `make prod-certs` manually, then retry `make prod`.

**Prisma Studio blank or login loop**
Make sure the DB is running (`docker ps`). For prod, use `make prod-studio` — it connects to the prod DB container, not localhost.

**Port already in use**
`make fclean` stops processes on ports 3000, 3001, and 5555. For port 8443 run `fuser -k 8443/tcp` manually.
