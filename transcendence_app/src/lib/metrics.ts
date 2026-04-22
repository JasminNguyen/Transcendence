import client from "prom-client";

// Collect default Node.js metrics (event loop lag, heap, GC, etc.)
client.collectDefaultMetrics();

// HTTP request duration histogram (RED method)
export const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
});

// HTTP request counter
export const httpRequestsTotal = new client.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"] as const,
});

// Business metrics
export const loginTotal = new client.Counter({
  name: "app_login_total",
  help: "Total login attempts",
  labelNames: ["success"] as const,
});

export const signupTotal = new client.Counter({
  name: "app_signup_total",
  help: "Total signup attempts",
});

export const activeSessionsGauge = new client.Gauge({
  name: "app_active_sessions",
  help: "Number of active sessions",
});

// Logged errors counter — incremented by `logger.error` in production so that
// error rates are visible in Prometheus/Grafana even though we don't ship the
// messages themselves.
export const appErrorsTotal = new client.Counter({
  name: "app_errors_total",
  help: "Total number of errors logged via logger.error",
  labelNames: ["source"] as const,
});

export const register = client.register;
