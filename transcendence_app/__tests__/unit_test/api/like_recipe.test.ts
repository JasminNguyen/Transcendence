import request from "supertest";

const baseURL = "http://localhost:3000";

/**
 * Authenticates a seeded user and returns the session cookie.
 */
async function loginAs(username_email: string, password: string): Promise<string> {
  const res = await request(baseURL).post("/api/login").send({ username_email, password });
  return res.headers["set-cookie"][0];
}

// ─── GET /api/recipes/likes ───────────────────────────────────────────────────

describe("GET /api/recipes/likes", () => {
  test("returns 401 when unauthenticated", async () => {
    const res = await request(baseURL).get("/api/recipes/likes");
    expect(res.status).toBe(401);
  });

  test("returns 200 with an ids array when authenticated", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request(baseURL).get("/api/recipes/likes").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("ids");
    expect(Array.isArray(res.body.ids)).toBe(true);
  });
});

// ─── POST /api/recipes/[id]/like ─────────────────────────────────────────────

describe("POST /api/recipes/[id]/like", () => {
  test("returns 401 when unauthenticated", async () => {
    const res = await request(baseURL).post("/api/recipes/1/like");
    expect(res.status).toBe(401);
  });

  test("likes a recipe and returns liked: true", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request(baseURL).post("/api/recipes/1/like").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ liked: true });
  });

  test("liked recipe appears in GET /api/recipes/likes", async () => {
    const cookie = await loginAs("alice", "123");
    await request(baseURL).post("/api/recipes/1/like").set("Cookie", cookie);
    const res = await request(baseURL).get("/api/recipes/likes").set("Cookie", cookie);
    expect(res.body.ids).toContain(1);
  });

  test("liking the same recipe twice is idempotent", async () => {
    const cookie = await loginAs("alice", "123");
    await request(baseURL).post("/api/recipes/1/like").set("Cookie", cookie);
    const res = await request(baseURL).post("/api/recipes/1/like").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ liked: true });
  });

  test("returns 400 for an invalid (non-numeric) recipe id", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request(baseURL).post("/api/recipes/abc/like").set("Cookie", cookie);
    expect(res.status).toBe(400);
  });

  test("returns 404 for a non-existent recipe id", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request(baseURL).post("/api/recipes/999999/like").set("Cookie", cookie);
    expect(res.status).toBe(404);
  });
});

// ─── DELETE /api/recipes/[id]/like ───────────────────────────────────────────

describe("DELETE /api/recipes/[id]/like", () => {
  test("returns 401 when unauthenticated", async () => {
    const res = await request(baseURL).delete("/api/recipes/1/like");
    expect(res.status).toBe(401);
  });

  test("unlikes a recipe and returns liked: false", async () => {
    const cookie = await loginAs("alice", "123");
    // Ensure the recipe is liked first
    await request(baseURL).post("/api/recipes/1/like").set("Cookie", cookie);
    const res = await request(baseURL).delete("/api/recipes/1/like").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ liked: false });
  });

  test("unliked recipe is removed from GET /api/recipes/likes", async () => {
    const cookie = await loginAs("alice", "123");
    await request(baseURL).post("/api/recipes/1/like").set("Cookie", cookie);
    await request(baseURL).delete("/api/recipes/1/like").set("Cookie", cookie);
    const res = await request(baseURL).get("/api/recipes/likes").set("Cookie", cookie);
    expect(res.body.ids).not.toContain(1);
  });

  test("returns 400 for an invalid (non-numeric) recipe id", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request(baseURL).delete("/api/recipes/abc/like").set("Cookie", cookie);
    expect(res.status).toBe(400);
  });

  test("returns 404 for a non-existent recipe id", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request(baseURL).delete("/api/recipes/999999/like").set("Cookie", cookie);
    expect(res.status).toBe(404);
  });
});

// ─── GET /api/recipes?likedOnly=true ─────────────────────────────────────────

describe("GET /api/recipes?likedOnly=true", () => {
  test("returns 200 and only liked recipes", async () => {
    const cookie = await loginAs("alice", "123");
    // Like recipe 2 and ensure recipe 1 is not liked
    await request(baseURL).delete("/api/recipes/1/like").set("Cookie", cookie);
    await request(baseURL).post("/api/recipes/2/like").set("Cookie", cookie);

    const res = await request(baseURL).get("/api/recipes?likedOnly=true").set("Cookie", cookie);

    expect(res.status).toBe(200);
    const ids: number[] = res.body.recipes.map((r: { id: number }) => r.id);
    expect(ids).toContain(2);
    expect(ids).not.toContain(1);

    // Cleanup
    await request(baseURL).delete("/api/recipes/2/like").set("Cookie", cookie);
  });

  test("returns empty list when no recipes are liked", async () => {
    const cookie = await loginAs("bob", "123");
    // Ensure bob has no likes
    const likesRes = await request(baseURL).get("/api/recipes/likes").set("Cookie", cookie);
    for (const id of likesRes.body.ids as number[]) {
      await request(baseURL).delete(`/api/recipes/${id}/like`).set("Cookie", cookie);
    }

    const res = await request(baseURL).get("/api/recipes?likedOnly=true").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.body.recipes).toHaveLength(0);
  });
});
