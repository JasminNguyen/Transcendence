import request from "supertest";

describe("test_db", () => {
  test("recipes db not empty", async () => {
    const res = await request("http://localhost:3000").get("/api/recipes");
    expect(res.status).toBe(200);
    const { recipes, total } = res.body;
    expect(recipes.length).toBeGreaterThan(0);
    expect(total).toBeGreaterThanOrEqual(recipes.length);
  });
});

describe("test_db", () => {
  test("users db not empty", async () => {
    const res = await request("http://localhost:3000").get("/api/users");
    expect(res.status).toBe(200);
    const { users, total } = res.body;
    expect(users.length).toBeGreaterThan(0);
    expect(total).toBeGreaterThanOrEqual(users.length);
  });
});
