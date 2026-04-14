import request from "supertest";
import { prisma } from "@/lib/prisma";

const baseURL = "http://localhost:3000";

/**
 * Authenticates a seeded user and returns the session cookie.
 * @param username_email User login identifier.
 * @param password User password.
 * @returns Session cookie string from the login response.
 */
async function loginAs(username_email: string, password: string): Promise<string> {
  const res = await request(baseURL).post("/api/login").send({ username_email, password });
  return res.headers["set-cookie"]?.[0] ?? "";
}

describe("PATCH /api/profile avatar storage key validation", () => {
  let cookie = "";
  let userId = "";

  beforeAll(async () => {
    cookie = await loginAs("alice", "123");

    const user = await prisma.user.findUnique({
      where: { username: "alice" },
      select: { id: true },
    });

    userId = user?.id ?? "";
  });

  afterEach(async () => {
    if (userId) {
      await prisma.asset.deleteMany({
        where: { userAvatarId: userId },
      });
    }
  });

  test("rejects avatar storage keys with path segments", async () => {
    const res = await request(baseURL).patch("/api/profile").set("Cookie", cookie).send({
      field: "avatarUrl",
      value: "https://example.com/avatar.png",
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Avatar file name contains invalid path segments" });
  });

  test("rejects avatar storage keys with path traversal", async () => {
    const res = await request(baseURL).patch("/api/profile").set("Cookie", cookie).send({
      field: "avatarUrl",
      value: "../secret.png",
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Avatar file name contains invalid path segments" });
  });

  test("accepts a valid avatar storage key", async () => {
    const avatarUrl = "alice_test_avatar.png";

    const res = await request(baseURL).patch("/api/profile").set("Cookie", cookie).send({
      field: "avatarUrl",
      value: avatarUrl,
    });

    expect(res.status).toBe(200);
    expect(res.body.avatar?.url).toBe(avatarUrl);

    const avatarAsset = await prisma.asset.findUnique({
      where: { userAvatarId: userId },
      select: {
        kind: true,
        url: true,
        storageKey: true,
      },
    });

    expect(avatarAsset).toEqual({
      kind: "AVATAR",
      url: avatarUrl,
      storageKey: avatarUrl,
    });
  });
});
