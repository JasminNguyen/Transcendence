const isProd = process.env.NODE_ENV === "production";
const isServer = typeof window === "undefined";

function incrementErrorMetric() {
  if (!isProd || !isServer) return;
  // Lazy import keeps prom-client out of the client bundle.
  import("./metrics")
    .then(({ appErrorsTotal }) => {
      appErrorsTotal.inc({ source: "logger" });
    })
    .catch(() => {
      // Metric increment failures must never break the caller.
    });
}

export const logger = {
  log: (...args: unknown[]) => {
    if (!isProd) console.log(...args);
  },
  info: (...args: unknown[]) => {
    if (!isProd) console.info(...args);
  },
  warn: (...args: unknown[]) => {
    if (!isProd) console.warn(...args);
  },
  error: (...args: unknown[]) => {
    if (!isProd) {
      console.error(...args);
      return;
    }
    incrementErrorMetric();
  },
  debug: (...args: unknown[]) => {
    if (!isProd) console.debug(...args);
  },
};
