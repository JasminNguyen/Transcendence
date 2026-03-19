import request from "supertest";

/**
 * Authenticates a seeded user and returns the session cookie.
 * @param username_email User login identifier (username or email).
 * @param password User password.
 * @returns Session cookie string from the login response.
 */
async function loginAs(username_email: string, password: string): Promise<string> {
  const res = await request("http://localhost:3000")
    .post("/api/login")
    .send({ username_email, password });
  return res.headers["set-cookie"][0];
}

describe("Landing Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/");
    expect(res.status).toBe(200);
  });
});

describe("Registration Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/registration");
    expect(res.status).toBe(200);
  });
});

describe("Login Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/login");
    expect(res.status).toBe(200);
  });
});

describe("Terms and Conditions Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/termsAndConditions");
    expect(res.status).toBe(200);
  });
});

describe("Privacy Policy Page", () => {
  test("returns 200 OK", async () => {
    const res = await request("http://localhost:3000").get("/privacyPolicy");
    expect(res.status).toBe(200);
  });
});

describe("User Dashboard Page", () => {
  test("returns 307 when unauthenticated", async () => {
    const res = await request("http://localhost:3000").get("/userDashboard");
    expect(res.status).toBe(307);
  });

  test("returns 200 when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000").get("/userDashboard").set("Cookie", cookie);
    expect(res.status).toBe(200);
  });
});
// without connection return a redirection
describe("Profile Page", () => {
  test("returns 307 when unauthenticated", async () => {
    const res = await request("http://localhost:3000").get("/userDashboard/profile");
    expect(res.status).toBe(307);
  });

  test("returns 200 when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000")
      .get("/userDashboard/profile")
      .set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.text).toContain("User Profile");
    expect(res.text).toContain("alice@example.com");
  });
});

describe("Browse Recipes Page", () => {
  test("returns 307 when unauthenticated", async () => {
    const res = await request("http://localhost:3000").get("/recipeBrowser");
    expect(res.status).toBe(307);
  });

  test("returns 200 when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000").get("/recipeBrowser").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.text).not.toContain("error_in_the_page");
  });
});

describe("Recipe Detail Page", () => {
  test("returns 307 when unauthenticated", async () => {
    const res = await request("http://localhost:3000").get("/recipe/1");
    expect(res.status).toBe(307);
  });

  test("returns 200 with a valid recipe ID when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000").get("/recipe/1").set("Cookie", cookie);
    expect(res.status).toBe(200);
  });

  test("recipe/1 body does not contain an error message when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000").get("/recipe/1").set("Cookie", cookie);
    expect(res.text).not.toContain("error_in_the_page");
  });
});

describe("My Recipes Page", () => {
  test("returns 307 when unauthenticated", async () => {
    const res = await request("http://localhost:3000").get("/my_recipes");
    expect(res.status).toBe(307);
  });

  test("returns 200 when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000").get("/my_recipes").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.text).not.toContain("error_in_the_page");
    expect(res.text).toContain("My Recipes");
    expect(res.text).toContain("Favorite Recipes");
  });
});

describe("Fridge Page", () => {
  test("returns 307 when unauthenticated", async () => {
    const res = await request("http://localhost:3000").get("/fridge");
    expect(res.status).toBe(307);
  });

  test("returns 200 when logged in", async () => {
    const cookie = await loginAs("alice", "123");
    const res = await request("http://localhost:3000").get("/fridge").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.text).not.toContain("error_in_the_page");
    expect(res.text).toContain("Fridge to Recipe");
  });
});
