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
      width: 8,
      height: 8,
      channels: 3,
      background: { r: 220, g: 80, b: 80 },
    },
  })
    .png()
    .toBuffer();
}

describe("POST /api/uploads/recipe", () => {
  let cookie = "";
  let recipeId: number | null = null;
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
    if (recipeId !== null) {
      await rm(path.join(process.cwd(), "public", "recipes", String(recipeId)), {
        recursive: true,
        force: true,
      });

      await prisma.recipe.deleteMany({
        where: { id: recipeId },
      });

      recipeId = null;
    }
  });

  test("returns 401 when unauthenticated", async () => {
    const imageBuffer = await createPngBuffer();

    const res = await request(baseURL)
      .post("/api/uploads/recipe")
      .field("kind", "recipe_image")
      .field("recipeId", "1")
      .attach("file", imageBuffer, {
        filename: "recipe.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain("Unauthorized");
  });

  test("returns 400 for invalid recipeId", async () => {
    const imageBuffer = await createPngBuffer();

    const res = await request(baseURL)
      .post("/api/uploads/recipe")
      .set("Cookie", cookie)
      .field("kind", "recipe_image")
      .field("recipeId", "not-a-number")
      .attach("file", imageBuffer, {
        filename: "recipe.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid recipeId" });
  });

  test("returns 400 for invalid MIME type", async () => {
    recipeId = (
      await prisma.recipe.create({
        data: {
          name: `Recipe upload MIME test ${Date.now()}`,
          authorId: userId,
          imageCount: 0,
        },
        select: { id: true },
      })
    ).id;

    const res = await request(baseURL)
      .post("/api/uploads/recipe")
      .set("Cookie", cookie)
      .field("kind", "recipe_image")
      .field("recipeId", String(recipeId))
      .attach("file", Buffer.from("not an image"), {
        filename: "recipe.txt",
        contentType: "text/plain",
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("Allowed types: WEBP, JPEG, PNG");
  });

  test("returns 404 when recipe does not exist", async () => {
    const imageBuffer = await createPngBuffer();

    const res = await request(baseURL)
      .post("/api/uploads/recipe")
      .set("Cookie", cookie)
      .field("kind", "recipe_image")
      .field("recipeId", "999999999")
      .attach("file", imageBuffer, {
        filename: "recipe.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Recipe not found or not owned by user" });
  });

  test("uploads a recipe image, converts it to webp, and resizes it to 1024x1024", async () => {
    recipeId = (
      await prisma.recipe.create({
        data: {
          name: `Recipe upload success test ${Date.now()}`,
          authorId: userId,
          imageCount: 0,
        },
        select: { id: true },
      })
    ).id;

    const imageBuffer = await createPngBuffer();

    const res = await request(baseURL)
      .post("/api/uploads/recipe")
      .set("Cookie", cookie)
      .field("kind", "recipe_image")
      .field("recipeId", String(recipeId))
      .attach("file", imageBuffer, {
        filename: "recipe.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("File uploaded successfully");
    expect(res.body.url).toBe(`/recipes/${recipeId}/0.webp`);

    const savedFilePath = path.join(process.cwd(), "public", "recipes", String(recipeId), "0.webp");
    const metadata = await sharp(savedFilePath).metadata();
    const updatedRecipe = await prisma.recipe.findUnique({
      where: { id: recipeId },
      select: { imageCount: true },
    });

    expect(metadata.format).toBe("webp");
    expect(metadata.width).toBe(1024);
    expect(metadata.height).toBe(1024);
    expect(updatedRecipe?.imageCount).toBe(1);
  });
});
