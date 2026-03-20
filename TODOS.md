# TODOs

## P2 — Log Aggregation (Grafana Loki)

**What:** Add Grafana Loki to the monitoring stack for log aggregation.
**Why:** Currently no way to search or correlate logs across services. Debugging production issues requires SSH-ing into containers. Loki scrapes Docker stdout without code changes and integrates directly into the existing Grafana dashboards.
**Pros:** Unified observability (metrics + logs in one place), no app code changes needed.
**Cons:** Adds another Docker service (~100MB RAM), requires Loki config and Grafana datasource.
**Context:** The Prometheus + Grafana stack is already in place (emdash/set-up-7cy branch). Loki plugs into the same Grafana instance. Use the Loki Docker driver or Promtail to forward container logs.
**Effort:** M (human: ~1 week / CC: ~30 min)
**Depends on:** Monitoring PR (emdash/set-up-7cy) merged first.

## P2 — Structured Logging (pino + correlation IDs)

**What:** Replace `console.error()` calls with `pino` structured JSON logging and add request correlation IDs.
**Why:** The app has only 5 `console.error()` calls and no structured logging. When something breaks in production, there's no way to trace a request through the system. Pino produces JSON logs that Loki can parse and index.
**Pros:** Every request gets a unique ID, logs are searchable/filterable, pairs perfectly with Loki.
**Cons:** Touches multiple existing API route files (login, users, 2FA, profile, recipes). Requires adding pino as a dependency.
**Context:** Current logging is bare `console.error()` in 5 files. Pino is the standard for Node.js structured logging (fast, JSON output). Add a middleware or helper that creates a logger per request with a correlation ID.
**Effort:** M (human: ~1 week / CC: ~20 min)
**Depends on:** Nothing, but pairs well with Loki TODO above.
