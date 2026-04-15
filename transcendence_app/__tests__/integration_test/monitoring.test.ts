import request from "supertest";

const BASE_URL = "http://localhost:3000";

describe("GET /api/health", () => {
  test("returns healthy status with DB connected", async () => {
    const res = await request(BASE_URL).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "healthy",
      db: "connected",
    });
    expect(typeof res.body.uptime).toBe("number");
    expect(res.body.uptime).toBeGreaterThanOrEqual(0);
  });
});

describe("GET /api/metrics", () => {
  test("returns Prometheus text format", async () => {
    const res = await request(BASE_URL).get("/api/metrics");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/plain");
    // Prometheus metrics contain HELP and TYPE lines
    expect(res.text).toContain("# HELP");
    expect(res.text).toContain("# TYPE");
  });

  test("includes Node.js runtime metrics", async () => {
    const res = await request(BASE_URL).get("/api/metrics");
    expect(res.text).toContain("process_cpu_user_seconds_total");
    expect(res.text).toContain("nodejs_heap_size_used_bytes");
  });

  test("includes custom business metrics", async () => {
    const res = await request(BASE_URL).get("/api/metrics");
    expect(res.text).toContain("app_login_total");
    expect(res.text).toContain("app_signup_total");
    expect(res.text).toContain("app_active_sessions");
  });

  test("includes HTTP request metrics", async () => {
    const res = await request(BASE_URL).get("/api/metrics");
    expect(res.text).toContain("http_request_duration_seconds");
    expect(res.text).toContain("http_requests_total");
  });
});
