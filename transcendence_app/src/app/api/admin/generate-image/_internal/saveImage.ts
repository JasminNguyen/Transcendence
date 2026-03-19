import { mkdirSync } from "fs";
import { join } from "path";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";

export async function saveImage(recipeId: number, buffer: Buffer): Promise<void> {
  const dir = join(process.cwd(), "public", "recipes", String(recipeId));
  mkdirSync(dir, { recursive: true });
  await sharp(buffer).webp().toFile(join(dir, "0.webp"));

  await prisma.recipe.update({
    where: { id: recipeId },
    data: { imageCount: 1 },
  });
}
