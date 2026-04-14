import { unlink } from "fs/promises";
import path from "node:path";

export async function deleteImageFile(recipeId: number, imageIndex: number) {
  const filePath = path.join(
    process.cwd(),
    "public",
    "recipes",
    String(recipeId),
    `${imageIndex}.webp`
  );
  try {
    await unlink(filePath);
  } catch {
    // file may already be gone, continue
  }
}
