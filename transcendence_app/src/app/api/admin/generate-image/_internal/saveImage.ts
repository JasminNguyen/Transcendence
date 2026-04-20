import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";
import { join } from "path";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";

/** Converts the buffer to WebP, writes it to disk, and creates the Asset row + updates imageCount. */
export async function saveImage(recipeId: number, buffer: Buffer): Promise<void> {
  const dir = join(process.cwd(), "public", "recipes", String(recipeId));
  mkdirSync(dir, { recursive: true });

  const webpBuffer = await sharp(buffer).webp().toBuffer();
  await writeFile(join(dir, "0.webp"), webpBuffer);

  const url = `/recipes/${recipeId}/0.webp`;

  await prisma.$transaction([
    prisma.asset.create({
      data: {
        kind: "RECIPE_IMAGE",
        storageKey: url,
        url,
        mimeType: "image/webp",
        sizeBytes: webpBuffer.length,
        width: 1024,
        height: 1024,
        sortOrder: 0,
        recipe: { connect: { id: recipeId } },
      },
    }),
    prisma.recipe.update({
      where: { id: recipeId },
      data: { imageCount: 1 },
    }),
  ]);
}
