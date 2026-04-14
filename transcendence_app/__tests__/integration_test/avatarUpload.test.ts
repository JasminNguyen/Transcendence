import { rm } from "fs/promises";
import path from "node:path";
import request from "supertest";
import sharp from "sharp";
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

/**
 * Creates a small PNG image buffer for multipart upload tests.
 * @returns Valid PNG bytes.
 */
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

describe("POST /api/uploads/avatar", () => {
  let cookie = "";
  const createdFiles: string[] = [];

  beforeAll(async () => {
    cookie = await loginAs("alice", "123");
  });

  afterEach(async () => {
    if (createdFiles.length > 0) {
      await prisma.asset.deleteMany({
        where: { storageKey: { in: [...createdFiles] } },
      });
    }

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
    const imageBuffer = await createPngBuffer();

    const res = await request(baseURL)
      .post("/api/uploads/avatar")
      .field("kind", "avatar")
      .attach("file", imageBuffer, {
        filename: "avatar.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain("Unauthorized");
  });

  test("returns 400 when file is missing", async () => {
    const res = await request(baseURL)
      .post("/api/uploads/avatar")
      .set("Cookie", cookie)
      .field("kind", "avatar");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Missing file or kind in the request" });
  });

  test("returns 400 when kind is missing", async () => {
    const imageBuffer = await createPngBuffer();

    const res = await request(baseURL)
      .post("/api/uploads/avatar")
      .set("Cookie", cookie)
      .attach("file", imageBuffer, {
        filename: "avatar.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Missing file or kind in the request" });
  });

  test("returns 400 for invalid MIME type", async () => {
    const res = await request(baseURL)
      .post("/api/uploads/avatar")
      .set("Cookie", cookie)
      .field("kind", "avatar")
      .attach("file", Buffer.from("not an image"), {
        filename: "avatar.txt",
        contentType: "text/plain",
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("Allowed types: PNG, JPEG, WEBP, GIF");
  });

  test("uploads an avatar and returns its storage key with metadata", async () => {
    const imageBuffer = await createPngBuffer();

    const res = await request(baseURL)
      .post("/api/uploads/avatar")
      .set("Cookie", cookie)
      .field("kind", "avatar")
      .attach("file", imageBuffer, {
        filename: "avatar.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("File uploaded successfully");
    expect(res.body.storageKey).toMatch(/^.+\.png$/);
    expect(res.body.sizeBytes).toEqual(expect.any(Number));
    expect(res.body.sizeBytes).toBeGreaterThan(0);

    const fileName = res.body.storageKey;
    createdFiles.push(fileName);

    const metadata = await sharp(
      path.join(process.cwd(), "private", "uploads", "avatars", fileName)
    ).metadata();

    expect(metadata.format).toBe("png");
    expect(metadata.width).toBe(16);
    expect(metadata.height).toBe(16);
  });
});
