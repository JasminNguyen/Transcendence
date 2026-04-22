import request from "supertest";
import { prisma } from "@/lib/prisma";
import {
  RAW_RECIPE_MAX_LENGTH,
  RAW_RECIPE_TRIMMED_MIN_LENGTH,
} from "@/lib/recipe-input/inputValidation";

const baseURL = "http://localhost:3000";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/drafts/prepare validation", () => {
  const id = Date.now();
  const user = {
    email: `draftprepare${id}@example.com`,
    username: `draftprepare${id}`,
    name: "Draft Prepare",
    password: "testpass123",
  };

  let cookie = "";

  test("setup: create user + login", async () => {
    await request(baseURL).post("/api/users").send(user);

    await prisma.user.update({
      where: { username: user.username },
      data: { emailVerified: true },
    });

    const loginRes = await request(baseURL).post("/api/login").send({
      username_email: user.username,
      password: user.password,
    });

    expect(loginRes.status).toBe(200);
    cookie = loginRes.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toContain("session=");
  });

  test("rejects whitespace-only rawText", async () => {
    const res = await request(baseURL)
      .post("/api/drafts/prepare")
      .set("Cookie", cookie)
      .send({ rawText: "   \n\t  ", sourceType: "PASTE" });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: `rawText must be at least ${RAW_RECIPE_TRIMMED_MIN_LENGTH} characters long after trimming whitespace`,
    });
  });

  test("rejects trimmed content shorter than minimum", async () => {
    const tooShort = "x".repeat(RAW_RECIPE_TRIMMED_MIN_LENGTH - 1);
    const res = await request(baseURL)
      .post("/api/drafts/prepare")
      .set("Cookie", cookie)
      .send({ rawText: `   ${tooShort}   `, sourceType: "PASTE" });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: `rawText must be at least ${RAW_RECIPE_TRIMMED_MIN_LENGTH} characters long after trimming whitespace`,
    });
  });

  test("rejects rawText longer than maximum", async () => {
    const tooLong = "x".repeat(RAW_RECIPE_MAX_LENGTH + 1);
    const res = await request(baseURL)
      .post("/api/drafts/prepare")
      .set("Cookie", cookie)
      .send({ rawText: tooLong, sourceType: "PASTE" });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: `rawText must be at most ${RAW_RECIPE_MAX_LENGTH} characters long`,
    });
  });
});
