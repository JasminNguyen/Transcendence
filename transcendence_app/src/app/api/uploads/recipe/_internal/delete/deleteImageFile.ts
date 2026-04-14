import { rename, unlink } from "fs/promises";
import path from "node:path";

export async function deleteImageFile(recipeId: number, imageIndex: number, imageCount: number) {
  const dir = path.join(process.cwd(), "public", "recipes", String(recipeId));

  try {
    await unlink(path.join(dir, `${imageIndex}.webp`));
  } catch {
    // file may already be gone, continue
  }

  for (let i = imageIndex + 1; i < imageCount; i++) {
    try {
      await rename(path.join(dir, `${i}.webp`), path.join(dir, `${i - 1}.webp`));
    } catch {
      // file may be missing, continue
    }
  }
}
