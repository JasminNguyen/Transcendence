# Transcendence

# Development & Production Environment

Modern web applications typically operate in **multiple environments**, each with different priorities:

| Environment | Primary Goals |
|------------|--------------|
| **Development** | Fast feedback, debugging, hot reloading |
| **Production** | Stability, security, reproducibility, performance |

Using a single configuration for both environments often introduces conflicts.

In earlier iterations of this project, development and production concerns were mixed:

- Node.js ran inside a Docker container
- Node.js also had to be installed locally for editor tooling (VS Code)
- Dependencies were installed both:
  - On the host machine
  - Inside the container

This resulted in several issues:

- Frequent container rebuilds during development
- Increased disk space usage (duplicated dependencies)
- Slower iteration cycles
- Unnecessary complexity

To address these problems, the environments were deliberately separated.

## Design Principles

The environment setup follows two key principles:

### Development optimizes for Developer Experience (DX)

During development, the focus is on:

- Rapid iteration
- Easy debugging
- Hot reloading
- Editor integration

For this reason:

✅ Node.js runs **locally on the host**  
✅ Docker is used **only for PostgreSQL**

Running Node.js locally provides full support for:

- Autocomplete
- Linting
- Type checking
- Prisma schema validation
- Fast hot reload cycles

A Node.js container would not provide advantages here and would instead slow down development.

### Production optimizes for Stability & Reproducibility

During evaluation / production, priorities shift to:

- Consistent runtime behavior
- Dependency isolation
- Reproducibility
- Deployment realism

For this reason:

✅ Node.js runs **inside a Docker container**  
✅ Dependencies are installed during the **image build phase**

This ensures:

- Deterministic dependency resolution (`pnpm install --frozen-lockfile`)
- Fast container startup
- No reliance on host-installed software
- Environment parity across machines

## Dependency Management Strategy

### Development Environment

Dependencies are installed locally:

```bash
cd transcendence_app
pnpm install
```

The files:

- package.json
- pnpm-lock.yaml

guarantee identical dependency versions across the team.

## Environment Variables Convention

The project now uses one template naming convention everywhere:

- `.env.example` (never commit real secrets)

Recommended setup:

- Copy `transcendence_app/.env.example` to `transcendence_app/.env`
- Keep `DATABASE_URL` there for local Prisma workflows

Compatibility fallback:

- `transcendence_app/prisma.config.ts` first loads `transcendence_app/.env`
- then loads root `.env` (`/.env`) as a fallback source
- because `dotenv.config()` does not override existing variables, values from `transcendence_app/.env` take precedence

Root template:

- `/.env.example` exists as a project-level reference template

## Production Environment

Dependencies are installed during the Docker build phase, not container startup.

Why this matters:

- Dependencies become part of the image layer
- Containers start immediately
- No runtime installation overhead
- Fully reproducible builds

Installing dependencies at container runtime (`pnpm install` in command:) is considered poor practice in production systems.


## Usage

All workflows are managed through the Makefile.
This will:

- Verify Node.js installation
- Install/update dependencies
- Start PostgreSQL container
- Run Prisma migrations
- Seed the database
- Launch Prisma Studio

### TL;DR (Dev and Prod Setup)

```bash
# Show all available workflows
make help

# Development (DB in Docker, app on host)
make dev-run                # setup + Next.js on http://localhost:3000
make dev-pstudio            # optional: Prisma Studio on http://localhost:5555
make dev-run-pstudio        # optional: Next.js + Prisma Studio in one terminal

# Production-like (app + DB + nginx + monitoring in Docker)
make prod                   # full stack on https://localhost (HTTPS)
make prod-studio            # optional: Prisma Studio on http://localhost:5555
make prod-seed              # optional: run seeding job

# Stop stacks
make dev-down
make prod-down
```

### Linux note: avoid root-owned generated files

Dev tooling containers (`studio`, `seed`) run with your host UID/GID. This prevents root-owned files when bind mounts are used.

Set these once in your shell before running compose-based tooling:

```bash
export HOST_UID=$(id -u)
export HOST_GID=$(id -g)
```

Optional: add both exports to your shell profile (`~/.bashrc` or `~/.zshrc`).

## Getting Started

Use the `Makefile` as the single entry point for local workflows: run `make help` to see all available targets, then use `make dev` for the local development setup (DB container + migrations + seed) or `make prod` for the production-like Docker setup. The file is structured into clear sections (development, production, and cleanup) so commands stay predictable and safe: each target does one responsibility, larger workflows are composed from smaller targets, and the default `make` target shows help instead of performing destructive actions.

**Which port should be used in dev-mode to access page**
* the default mode of next.js is 3000 (if 3000 is already in use, it tries 3001->3002->3003->...)
* if you want to overwrite the default port: pnpm dev -- -p 4000
* in the development mode, the port setup was NOT hardcoded into package.json (so it is flexible)
  ("scripts": {
  "dev": "next dev -p 4000"
  })
* you are free to setup the port in the environmental variable for your own development setup:
  env PORT=4000 pnpm dev (or create a env.local file and define it there)

**How to access the page in dev-mode?**
* make dev for setting up the dev-environment
* make dev-run for setting up the environment && starting dev-server (maybe in separate terminal)
* make dev-seed for seeding the database (one-shot-job)
* (in separate terminal:) make dev-pstudio to run prisma studio and access it with http://localhost:5555"

**How to access the page in prod-mode**
* make prod to run full production/evaluation setup (app + db + studio + seed)
* open the app at: http://localhost:3000
* make prod-up to build/start only app + db containers
* make prod-studio to run prisma studio and access it with http://localhost:5555
* make prod-seed for seeding the database in production mode (one-shot-job)
* make prod-down to stop the production containers

**How to access the project's webpage using a VM with Oracles Virtual Box with the hosts browser:**
* Got to VM Settings → Network → Adapter 1 → NAT → Advanced → Port Forwarding
* Add a new rule to forward the clients port (of the VM) to the host, e. g.:
  Field	Value
  Name	HTTPS
  Protocol	TCP
  Host IP	(leave empty)
  Host Port	3000
  Guest IP	(leave empty)
  Guest Port	3000 (next.js-default port)
* Do the same for postgres-db (by default: 5432)
* If you have ufw enabled (check: sudo ufw status), allow both the forwarded ports (sudo ufw allow 3000)
* Now you can access your web-project running on a VM from the browsers host by entering: http://localhost:3000
* You can also try to test it with curl -k https://localhost (-k = ignore TLS certificate warnings, useful for self-signed certs in dev setups)

## Route Groups and Layout Structure

The application uses **Next.js Route Groups** to organize pages with different layout requirements. Route groups (folder names in parentheses like `(auth)`, `(app)`, `(public)`) don't affect the URL structure but allow each group to have its own `layout.tsx` file.

**Why this approach?**

Without route groups, we would need to:
- Duplicate header and footer code across every page
- Manually wrap each page component with layout logic
- Risk inconsistencies when styling needs to change

Route groups solve this by applying a **single layout.tsx to all pages in that group**. When you add a new page to `(auth)`, it automatically gets the minimal, centered layout. When you add to `(app)`, it automatically gets the full header and footer.

Each route group's `layout.tsx` is minimal, it simply wraps page content with the appropriate layout component. Advantages of this approach
- Update headers once, all pages update automatically  
- Add new pages with zero layout boilerplate  
- Different sections (auth, app, public) can have different visual designs easily

## Monitoring System (Prometheus & Grafana) — Major Module

### Why Monitoring?

Without observability, debugging production issues means SSH-ing into containers and grepping logs. The monitoring module provides real-time visibility into application health, database performance, and container resource usage — with automated alerts when something breaks.

### Architecture

```
  User ──▶ :443 (HTTPS) ──▶ nginx ──▶ Next.js app ──▶ PostgreSQL
                              │
                              ├──▶ /grafana → Grafana dashboards
                              │
                         Prometheus scrapes:
                           ├── app:3000/api/metrics    (Node.js + business metrics)
                           ├── postgres-exporter:9187  (DB metrics)
                           ├── nginx-exporter:9113     (HTTP traffic metrics)
                           └── cadvisor:8080           (container CPU/memory/disk)
```

### Components

| Service | Purpose | Port |
|---------|---------|------|
| **Prometheus** | Metrics collection and alerting | 9090 (internal) |
| **Grafana** | Dashboard visualization | Via nginx at `/grafana` |
| **postgres-exporter** | PostgreSQL metrics | 9187 (internal) |
| **nginx-exporter** | HTTP request metrics | 9113 (internal) |
| **cAdvisor** | Container resource metrics | 8080 (internal) |

### Access Instructions

1. Start the full production stack: `make prod`
2. Open Grafana: **https://localhost/grafana**
3. Login with:
   - **Username:** `admin`
   - **Password:** Value of `GRAFANA_ADMIN_PASSWORD` in `.env` (default: `transcendence_admin`)

### Custom Dashboards

Three auto-provisioned dashboards are available in the "Transcendence" folder:

1. **Golden Signals** — Service health status (UP/DOWN), nginx request rate, active connections, login/signup rates, Node.js event loop lag, heap usage
2. **PostgreSQL** — Database size, active connections, transaction rate (commits vs rollbacks), cache hit ratio
3. **Container Resources** — CPU usage, memory usage, network I/O, and disk I/O per container

### Metrics Collected

**Application metrics** (via `prom-client`):
- `app_login_total` — Login attempts (success/failure)
- `app_signup_total` — User registrations
- Node.js runtime: event loop lag, heap size, GC pauses, active handles

**Infrastructure metrics:**
- Nginx: request rate, active connections, error rates
- PostgreSQL: connections, database size, transactions, cache hit ratio
- Containers: CPU, memory, network, disk per container

### Alerting Rules

Alerts are configured in Prometheus and visible in Grafana:
- **TargetDown** — Any monitored service becomes unreachable
- **AppDown** — Next.js application is not responding
- **PostgresDown** — Database is unreachable
- **HighNginxErrorRate** — More than 10% of requests return 5xx errors
- **HighDatabaseConnections** — PostgreSQL exceeds 80 active connections
- **HighEventLoopLag** — Node.js event loop p99 exceeds 500ms

### Security

- Grafana requires authentication (non-default password, configurable via `.env`)
- Prometheus is only accessible within the Docker network (not exposed to host)
- All monitoring endpoints are internal-only
- All traffic goes through nginx with HTTPS (TLS)

### HTTPS

The production setup uses nginx as a reverse proxy with TLS termination:
- Self-signed certificates are auto-generated on first `make prod` run
- HTTP (port 80) redirects to HTTPS (port 443)
- Certificates are stored in `docker/nginx/certs/` (gitignored)
## Individual Contributions

### Markus S.

- Implemented the user-browser page as a client-side rendered search interface and the friend-browser page as a server-side rendered view for existing friendships and friend-request data. A key challenge on the user-browser page was enabling responsive client-side search and filtering behavior, which required client-side rendering so user input could update the visible results directly in the browser without waiting for a full page reload. A key challenge on the friend-browser page was connecting the request workflow to the database so incoming requests, outgoing requests, and accepted friendships could be loaded and handled consistently.
- Implemented the reusable `FlexibleTable` component together with the reusable `Button` / `ButtonLink` component and the related row-action components used by the browser views. A central challenge was responsive rendering: traditional tables work well on desktop because users can compare columns side by side, but they become hard to read and interact with on narrow mobile screens when rows contain long emails, timestamps, and multiple action buttons. This was addressed by designing the table system in two responsive layers: a shared scroll-safe desktop table with controlled column widths and wrapping rules, plus a stacked mobile card view for the friend-browser page. The final solution chooses one render mode per viewport so the same data stays understandable and usable across different screen sizes while avoiding duplicate row-action trees and reusing a consistent button design for the actions.

-------------------------------------------------------------------------------------------------------------------------------------------------------------------------
## OLD VERSION ##
note about `node_modules`:
`docker-compose.yml` mounts `/app/node_modules` as a named Docker volume (`node_modules:/app/node_modules`).
That means your host folder `transcendence_app/node_modules` can stay empty even though dependencies are installed
inside the running container.

check if everything is set up to reach the website:
docker compose logs -f app
Why? -> docker containers might be running, but next.js is still doing startup work(installing packages, generating prisma client, applying migrations), webserver isn't listening until next dev actually starts

start prisma studio:
docker compose exec app sh -lc 'BROWSER=none npx prisma studio --port 5555' (now done automatically with make)

after modifying the tables, we have to migrate them in order to add them to the prisma/migrations folder:
docker compose exec app sh -lc 'npx prisma migrate dev' (done manually)

if the modification is already inside prisma/migrations we just have to run make since the Makefile calls 'npx prisma migrate deploy' which will apply the migration automatically

seed tables:
docker compose exec app sh -lc 'npx prisma db seed'

add User via app API:
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"bob@example.com","name":"Bob","username":"Bobbie","password":"123"}'

verify User is there even after startup (docker compose down
docker compose up -d):
curl http://localhost:3000/api/users

go inside db:
docker exec -it postgres-db /bin/bash
root@cbcc0df800fd:/# psql -U postgres -d postgres_db

check Tables:
postgres_db=# \dt

check Users:
postgres_db=# SELECT * FROM "User";

exit db: \q

exit container:
exit


get a shell in one of the containers:
docker compose exec app sh

execute typescript in the container (use in container shell):
npx tsx scripts/preprocess_pad_thai.ts
