import { mkdir, rm, writeFile } from "fs/promises";
import path from "node:path";
import request from "supertest";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";

const baseURL = "http://localhost:3000";

async function loginAs(username_email: string, password: string): Promise<string> {
  const res = await request(baseURL).post("/api/login").send({ username_email, password });
  return res.headers["set-cookie"]?.[0] ?? "";
}

async function createPngBuffer(): Promise<Buffer> {
  return sharp({
    create: {
      width: 16,
      height: 16,
      channels: 3,
      background: { r: 80, g: 140, b: 220 },
    },
  })
    .png()
    .toBuffer();
}

describe("GET /api/getAvatar", () => {
  let cookie = "";
  let userId = "";
  const createdFiles: string[] = [];

  beforeAll(async () => {
    cookie = await loginAs("alice", "123");

    const user = await prisma.user.findUnique({
      where: { username: "alice" },
      select: { id: true },
    });

    userId = user?.id ?? "";
  });

  afterEach(async () => {
    await prisma.asset.deleteMany({
      where: { userAvatarId: userId },
    });

    while (createdFiles.length > 0) {
      const fileName = createdFiles.pop();
      if (!fileName) {
        continue;
      }

      await rm(path.join(process.cwd(), "private", "uploads", "avatars", fileName), {
        force: true,
      });
    }
  });

  test("returns 401 when unauthenticated", async () => {
    const res = await request(baseURL).get("/api/getAvatar");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  test("returns 404 when the user has no avatar asset", async () => {
    const res = await request(baseURL).get("/api/getAvatar").set("Cookie", cookie);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Avatar not found" });
  });

  test("returns 404 when the avatar asset exists but the file is missing", async () => {
    await prisma.asset.create({
      data: {
        kind: "AVATAR",
        storageKey: "missing-avatar.png",
        url: "missing-avatar.png",
        mimeType: "image/png",
        sizeBytes: 123,
        userAvatar: {
          connect: { id: userId },
        },
      },
    });

    const res = await request(baseURL).get("/api/getAvatar").set("Cookie", cookie);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Avatar file not found on disk" });
  });

  test("returns 200 with the correct Content-Type when the avatar file exists", async () => {
    const storageKey = "alice_test_avatar.png";
    const imageBuffer = await createPngBuffer();
    createdFiles.push(storageKey);

    await mkdir(path.join(process.cwd(), "private", "uploads", "avatars"), { recursive: true });
    await writeFile(
      path.join(process.cwd(), "private", "uploads", "avatars", storageKey),
      imageBuffer
    );

    await prisma.asset.create({
      data: {
        kind: "AVATAR",
        storageKey,
        url: storageKey,
        mimeType: "image/png",
        sizeBytes: imageBuffer.length,
        userAvatar: {
          connect: { id: userId },
        },
      },
    });

    const res = await request(baseURL).get("/api/getAvatar").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("image/png");
    expect(Buffer.isBuffer(res.body)).toBe(true);
  });
});
