import request from "supertest";

describe("Landing Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/");
    expect(res.status).toBe(200);
  });
});

describe("Registration Page", () => {
  test("return 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/registration");
    expect(res.status).toBe(200);
  });
});

describe("Login Page", () => {
  test("return 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/login");
    expect(res.status).toBe(200);
  });
});

// without connection return a redirection
describe("userDashboard Page", () => {
  test("return 307 cause not connected", async () => {
    const res = await request("http://localhost:3000").get("/userDashboard");
    expect(res.status).toBe(307);
  });
});

describe("browes recipes Page", () => {
  test("return 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/recipeBrowser");
    expect(res.status).toBe(200);
  });
});
