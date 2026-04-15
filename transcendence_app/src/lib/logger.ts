const isProd = process.env.NODE_ENV === "production";
const isServer = typeof window === "undefined";

function incrementErrorMetric() {
  if (!isProd || !isServer) return;
  import("./metrics")
    .then(({ appErrorsTotal }) => {
      appErrorsTotal.inc({ source: "logger" });
    })
    .catch(() => {
      // Metric increment failures must never break the caller.
    });
}

function serializeArg(arg: unknown): unknown {
  if (arg instanceof Error) {
    return { name: arg.name, message: arg.message, stack: arg.stack };
  }
  return arg;
}

function writeStructured(level: "error" | "warn" | "info", args: unknown[]) {
  if (!isServer) return;
  const entry = {
    level,
    time: new Date().toISOString(),
    msg: args.map(serializeArg),
  };
  try {
    process.stderr.write(JSON.stringify(entry) + "\n");
  } catch {
    // Never let a logging failure bubble up into request handling.
  }
}

export const logger = {
  log: (...args: unknown[]) => {
    if (!isProd) console.log(...args);
  },
  info: (...args: unknown[]) => {
    if (!isProd) console.info(...args);
  },
  warn: (...args: unknown[]) => {
    if (!isProd) {
      console.warn(...args);
      return;
    }
    writeStructured("warn", args);
  },
  error: (...args: unknown[]) => {
    if (!isProd) {
      console.error(...args);
      return;
    }
    writeStructured("error", args);
    incrementErrorMetric();
  },
  debug: (...args: unknown[]) => {
    if (!isProd) console.debug(...args);
  },
};
