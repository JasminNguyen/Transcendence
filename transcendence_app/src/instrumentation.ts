export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Fail fast at startup if critical config is missing. Refusing to boot is
    // louder than a lazy throw on first signup — the operator sees the error
    // in the same terminal where they triggered the deploy.
    const { getAppUrl, isProductionRuntime } = await import("@/lib/appConfig");
    if (isProductionRuntime()) getAppUrl();

    // Import metrics module on server startup to initialize collectors
    // This ensures prom-client default metrics are collecting from the start
    await import("@/lib/metrics");
  }
}
