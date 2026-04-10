import request from "supertest";

const baseURL = "http://localhost:3000";

type RecipeRow = {
  id: number;
  name?: string;
};

/**
 * Authenticates a seeded user and returns the session cookie.
 */
async function loginAs(username_email: string, password: string): Promise<string> {
  const res = await request(baseURL).post("/api/login").send({ username_email, password });
  return res.headers["set-cookie"][0];
}

/**
 * Sets current authenticated user's dietary preferences via profile API.
 */
async function setDietaries(cookie: string, dietaries: string[]) {
  const res = await request(baseURL)
    .patch("/api/profile")
    .set("Cookie", cookie)
    .send({ field: "dietaries", value: dietaries });

  expect(res.status).toBe(200);
}

describe("GET /api/recipes?myPreferenceOnly=true", () => {
  test("returns 200 when unauthenticated (no crash)", async () => {
    const res = await request(baseURL).get("/api/recipes?myPreferenceOnly=true");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.recipes)).toBe(true);
  });

  test("returns all recipes when user has no dietary preferences", async () => {
    const cookie = await loginAs("alice", "123");
    await setDietaries(cookie, []);

    const res = await request(baseURL)
      .get("/api/recipes?myPreferenceOnly=true&fields=id&orderByField=id&orderByDirection=asc")
      .set("Cookie", cookie);

    expect(res.status).toBe(200);
    const ids = (res.body.recipes as RecipeRow[]).map((r) => r.id);
    expect(ids).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test("returns only Vegan-compatible recipes for a Vegan user", async () => {
    const cookie = await loginAs("alice", "123");
    await setDietaries(cookie, ["Vegan"]);

    const res = await request(baseURL)
      .get("/api/recipes?myPreferenceOnly=true&fields=id,name")
      .set("Cookie", cookie);

    expect(res.status).toBe(200);

    const ids = (res.body.recipes as RecipeRow[]).map((r) => r.id);
    expect(ids).toEqual([1]);
  });

  test("returns all Vegetarian-compatible recipes for a Vegetarian user", async () => {
    const cookie = await loginAs("alice", "123");
    await setDietaries(cookie, ["Vegetarian"]);

    const res = await request(baseURL)
      .get("/api/recipes?myPreferenceOnly=true&fields=id,name&orderByField=id&orderByDirection=asc")
      .set("Cookie", cookie);

    expect(res.status).toBe(200);

    const ids = (res.body.recipes as RecipeRow[]).map((r) => r.id);
    expect(ids).toEqual([1, 2, 4, 5]);
  });

  test("myPreferenceOnly takes precedence over manual dietary filter", async () => {
    const cookie = await loginAs("alice", "123");
    await setDietaries(cookie, ["Vegetarian"]);

    const res = await request(baseURL)
      .get("/api/recipes?myPreferenceOnly=true&where_dietaries_equals=Vegan&fields=id")
      .set("Cookie", cookie);

    expect(res.status).toBe(200);
    const ids = (res.body.recipes as RecipeRow[]).map((r) => r.id);
    expect(ids).toEqual([1, 2, 4, 5]);
  });
});
