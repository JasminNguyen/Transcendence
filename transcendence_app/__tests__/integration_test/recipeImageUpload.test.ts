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
      const dirPath = path.join(process.cwd(), "public", "recipes", String(recipeId));
      // NFS filesystems rename open files to .nfs* instead of unlinking, which can leave
      // the directory non-empty. Retry a few times to let the file handles close.
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          await rm(dirPath, { recursive: true, force: true });
          break;
        } catch {
          await new Promise((r) => setTimeout(r, 500));
        }
      }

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

  test("returns 404 when recipe is owned by another user", async () => {
    const other = await prisma.user.findUnique({
      where: { username: "bob" },
      select: { id: true },
    });
    const bobRecipe = await prisma.recipe.create({
      data: { name: `Bob recipe ${Date.now()}`, authorId: other!.id, imageCount: 0 },
      select: { id: true },
    });

    const imageBuffer = await createPngBuffer();
    const res = await request(baseURL)
      .post("/api/uploads/recipe")
      .set("Cookie", cookie)
      .field("kind", "recipe_image")
      .field("recipeId", String(bobRecipe.id))
      .attach("file", imageBuffer, { filename: "recipe.png", contentType: "image/png" });

    await prisma.recipe.delete({ where: { id: bobRecipe.id } });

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

describe("DELETE /api/uploads/recipe", () => {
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

  async function uploadImage(cookie: string, recipeId: number): Promise<void> {
    const imageBuffer = await createPngBuffer();
    await request(baseURL)
      .post("/api/uploads/recipe")
      .set("Cookie", cookie)
      .field("kind", "recipe_image")
      .field("recipeId", String(recipeId))
      .attach("file", imageBuffer, { filename: "recipe.png", contentType: "image/png" });
  }

  afterEach(async () => {
    if (recipeId !== null) {
      const dirPath = path.join(process.cwd(), "public", "recipes", String(recipeId));
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          await rm(dirPath, { recursive: true, force: true });
          break;
        } catch {
          await new Promise((r) => setTimeout(r, 500));
        }
      }
      await prisma.recipe.deleteMany({ where: { id: recipeId } });
      recipeId = null;
    }
  });

  test("returns 401 when unauthenticated", async () => {
    const res = await request(baseURL).delete("/api/uploads/recipe?recipeId=1");
    expect(res.status).toBe(401);
    expect(res.body.error).toContain("Unauthorized");
  });

  test("returns 400 for non-numeric imageIndex", async () => {
    const res = await request(baseURL)
      .delete("/api/uploads/recipe?recipeId=1&imageIndex=abc")
      .set("Cookie", cookie);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid imageIndex: must be an integer > 0" });
  });

  test("returns 400 for imageIndex equal to 0", async () => {
    const res = await request(baseURL)
      .delete("/api/uploads/recipe?recipeId=1&imageIndex=0")
      .set("Cookie", cookie);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid imageIndex: must be an integer > 0" });
  });

  test("returns 400 when imageIndex is out of range", async () => {
    recipeId = (
      await prisma.recipe.create({
        data: { name: `Recipe out of range test ${Date.now()}`, authorId: userId, imageCount: 0 },
        select: { id: true },
      })
    ).id;

    await uploadImage(cookie, recipeId); // imageCount becomes 1, only imageIndex=1 is valid

    const res = await request(baseURL)
      .delete(`/api/uploads/recipe?recipeId=${recipeId}&imageIndex=2`)
      .set("Cookie", cookie);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "imageIndex out of range" });
  });

  test("deletes the specified image and shifts subsequent images", async () => {
    recipeId = (
      await prisma.recipe.create({
        data: { name: `Recipe shift test ${Date.now()}`, authorId: userId, imageCount: 0 },
        select: { id: true },
      })
    ).id;

    await uploadImage(cookie, recipeId); // 0.webp
    await uploadImage(cookie, recipeId); // 1.webp
    await uploadImage(cookie, recipeId); // 2.webp

    // Delete imageIndex=2 (1-based) → deletes internal index 1 (1.webp), shifts 2.webp → 1.webp
    const res = await request(baseURL)
      .delete(`/api/uploads/recipe?recipeId=${recipeId}&imageIndex=2`)
      .set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Image deleted successfully");

    const { access } = await import("fs/promises");
    const dir = path.join(process.cwd(), "public", "recipes", String(recipeId));

    await expect(access(path.join(dir, "0.webp"))).resolves.toBeUndefined(); // untouched
    await expect(access(path.join(dir, "1.webp"))).resolves.toBeUndefined(); // was 2.webp, shifted down
    await expect(access(path.join(dir, "2.webp"))).rejects.toThrow(); // gone

    const updatedRecipe = await prisma.recipe.findUnique({
      where: { id: recipeId },
      select: { imageCount: true },
    });
    expect(updatedRecipe?.imageCount).toBe(2);

    const shiftedAsset = await prisma.asset.findFirst({
      where: { recipeId: recipeId!, sortOrder: 1 },
    });
    expect(shiftedAsset?.url).toBe(`/recipes/${recipeId}/1.webp`);

    const deletedAsset = await prisma.asset.findFirst({
      where: { recipeId: recipeId!, sortOrder: 2 },
    });
    expect(deletedAsset).toBeNull();
  });

  test("returns 400 for missing recipeId", async () => {
    const res = await request(baseURL).delete("/api/uploads/recipe").set("Cookie", cookie);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid recipeId" });
  });

  test("returns 400 for non-numeric recipeId", async () => {
    const res = await request(baseURL)
      .delete("/api/uploads/recipe?recipeId=abc")
      .set("Cookie", cookie);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid recipeId" });
  });

  test("returns 404 when recipe does not exist", async () => {
    const res = await request(baseURL)
      .delete("/api/uploads/recipe?recipeId=999999999")
      .set("Cookie", cookie);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Recipe not found or not owned by user" });
  });

  test("returns 404 when recipe is owned by another user", async () => {
    const other = await prisma.user.findUnique({
      where: { username: "bob" },
      select: { id: true },
    });
    const bobRecipe = await prisma.recipe.create({
      data: { name: `Bob recipe delete test ${Date.now()}`, authorId: other!.id, imageCount: 0 },
      select: { id: true },
    });

    const res = await request(baseURL)
      .delete(`/api/uploads/recipe?recipeId=${bobRecipe.id}`)
      .set("Cookie", cookie);

    await prisma.recipe.delete({ where: { id: bobRecipe.id } });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Recipe not found or not owned by user" });
  });

  test("returns 400 when recipe has no images", async () => {
    recipeId = (
      await prisma.recipe.create({
        data: { name: `Recipe no images ${Date.now()}`, authorId: userId, imageCount: 0 },
        select: { id: true },
      })
    ).id;

    const res = await request(baseURL)
      .delete(`/api/uploads/recipe?recipeId=${recipeId}`)
      .set("Cookie", cookie);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "No images to delete" });
  });

  test("deletes the last image, removes the file, and decrements imageCount", async () => {
    recipeId = (
      await prisma.recipe.create({
        data: { name: `Recipe delete success ${Date.now()}`, authorId: userId, imageCount: 0 },
        select: { id: true },
      })
    ).id;

    // Upload an image first
    const imageBuffer = await createPngBuffer();
    await request(baseURL)
      .post("/api/uploads/recipe")
      .set("Cookie", cookie)
      .field("kind", "recipe_image")
      .field("recipeId", String(recipeId))
      .attach("file", imageBuffer, { filename: "recipe.png", contentType: "image/png" });

    const filePath = path.join(process.cwd(), "public", "recipes", String(recipeId), "0.webp");

    const res = await request(baseURL)
      .delete(`/api/uploads/recipe?recipeId=${recipeId}`)
      .set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Image deleted successfully");

    const updatedRecipe = await prisma.recipe.findUnique({
      where: { id: recipeId },
      select: { imageCount: true },
    });
    expect(updatedRecipe?.imageCount).toBe(0);

    const assetCount = await prisma.asset.count({ where: { recipeId, sortOrder: 0 } });
    expect(assetCount).toBe(0);

    const { access } = await import("fs/promises");
    await expect(access(filePath)).rejects.toThrow();
  });
});
