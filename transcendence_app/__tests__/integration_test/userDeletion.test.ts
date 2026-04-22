// Integration tests for DELETE /api/users/me (account deletion).

import request from "supertest";
import { cpSync, existsSync, mkdirSync, rmSync } from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";

const baseURL = "http://localhost:3000";
const RECIPES_DIR = path.resolve(__dirname, "../../public/recipes");
const BACKUP_DIR = path.resolve(__dirname, "fixtures/recipe-images");
let recipeDirIdsToWaitForRemoval: string[] = [];

/**
 * Polls until `dirPath` no longer exists, then returns.
 * Used to wait for fire-and-forget rm() calls in the deletion route to settle
 * before restoring the backup — otherwise restored files get wiped afterward.
 * @param dirPath Directory to watch for removal.
 * @param maxMs Maximum time to wait before giving up.
 */
async function waitUntilGone(dirPath: string, maxMs = 5000): Promise<void> {
  const deadline = Date.now() + maxMs;
  while (existsSync(dirPath) && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 100));
  }
}

beforeAll(() => {
  mkdirSync(BACKUP_DIR, { recursive: true });
  cpSync(RECIPES_DIR, BACKUP_DIR, {
    recursive: true,
    filter: (src) => !src.endsWith("default.webp") && !path.basename(src).startsWith(".nfs"),
  });
});

afterAll(async () => {
  // The deletion route uses fire-and-forget rm(). Wait only for recipe directories
  // that belonged to johndoe and were expected to be removed by account deletion.
  // Waiting for every backed-up directory can hit the 5s hook timeout when other
  // users still own recipes whose directories should remain on disk.
  await Promise.all(
    recipeDirIdsToWaitForRemoval.map((id) => waitUntilGone(path.join(RECIPES_DIR, id)))
  );
  cpSync(BACKUP_DIR, RECIPES_DIR, {
    recursive: true,
    filter: (src) => !path.basename(src).startsWith(".nfs"),
  });
  rmSync(BACKUP_DIR, { recursive: true, force: true });
  await prisma.$disconnect();
}, 15000);

describe("DELETE /api/users/me", () => {
  const id = Date.now();
  const user = {
    email: `deletion${id}@example.com`,
    username: `deletion${id}`,
    name: "Delete Me",
    password: "testpass123",
  };

  let cookie = "";

  /**
   * Creates the test user, verifies their email directly in the DB, and logs
   * in to obtain a session cookie used by subsequent requests.
   */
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

  test("returns 401 when not authenticated", async () => {
    const res = await request(baseURL).delete("/api/users/me").send({ password: user.password });

    expect(res.status).toBe(401);
  });

  test("returns 400 when password field is missing", async () => {
    const res = await request(baseURL).delete("/api/users/me").set("Cookie", cookie).send({});

    expect(res.status).toBe(400);
  });

  test("returns 401 when password is incorrect", async () => {
    const res = await request(baseURL)
      .delete("/api/users/me")
      .set("Cookie", cookie)
      .send({ password: "wrongpassword" });

    expect(res.status).toBe(401);
  });

  test("deletes account successfully with correct password", async () => {
    const res = await request(baseURL)
      .delete("/api/users/me")
      .set("Cookie", cookie)
      .send({ password: user.password });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ message: "Account deleted" });

    const setCookie: string[] =
      (res.headers["set-cookie"] as unknown as string[] | undefined) ?? [];
    expect(
      setCookie.some(
        (c) =>
          c.startsWith("session=") &&
          (c.includes("Expires=Thu, 01 Jan 1970") || c.includes("Max-Age=0"))
      )
    ).toBe(true);
  });

  test("user no longer exists in the database", async () => {
    const deletedUser = await prisma.user.findUnique({
      where: { username: user.username },
    });

    expect(deletedUser).toBeNull();
  });

  test("old session cookie is rejected after deletion", async () => {
    const res = await request(baseURL)
      .delete("/api/users/me")
      .set("Cookie", cookie)
      .send({ password: user.password });

    expect(res.status).toBe(401);
  });
});

describe("DELETE /api/users/me — seeded user with recipes (John Doe)", () => {
  let cookie = "";

  /**
   * Logs in as the seeded John Doe user, who has recipes created during the
   * seed phase. These recipes exercise the onDelete: Restrict path that
   * requires explicit recipe deletion before the user row can be removed.
   */
  test("setup: login as johndoe", async () => {
    const loginRes = await request(baseURL).post("/api/login").send({
      username_email: "johndoe",
      password: "123",
    });

    expect(loginRes.status).toBe(200);
    cookie = loginRes.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toContain("session=");
  });

  test("johndoe has recipes before deletion", async () => {
    const johndoe = await prisma.user.findUnique({
      where: { username: "johndoe" },
      select: { id: true },
    });

    expect(johndoe).not.toBeNull();

    const recipes = await prisma.recipe.findMany({
      where: { authorId: johndoe!.id },
      select: { id: true },
    });

    expect(recipes.length).toBeGreaterThan(0);
    recipeDirIdsToWaitForRemoval = recipes.map((recipe) => String(recipe.id));
  });

  test("deletes johndoe's account successfully", async () => {
    const res = await request(baseURL)
      .delete("/api/users/me")
      .set("Cookie", cookie)
      .send({ password: "123" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ message: "Account deleted" });
  });

  test("johndoe no longer exists in the database", async () => {
    const deleted = await prisma.user.findUnique({ where: { username: "johndoe" } });
    expect(deleted).toBeNull();
  });

  test("johndoe's recipes are removed from the database", async () => {
    const recipes = await prisma.recipe.findMany({
      where: { author: { username: "johndoe" } },
      select: { id: true },
    });

    expect(recipes).toHaveLength(0);
  });
});
