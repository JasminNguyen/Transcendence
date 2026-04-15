export async function register() {
  // Import metrics module on server startup to initialize collectors
  // This ensures prom-client default metrics are collecting from the start
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("@/lib/metrics");
  }
}
