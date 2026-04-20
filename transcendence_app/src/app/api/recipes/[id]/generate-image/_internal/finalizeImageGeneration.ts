import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { saveImage } from "@/app/api/admin/generate-image/_internal/saveImage";
import { releaseImageGenerationLock } from "./imageLock";

/**
 * Persists the generated image, releases the generation lock, and records the rate-limit timestamp.
 * If any step fails, the lock is released so the user can retry.
 * Returns null on success, or a NextResponse error on failure.
 */
export async function finalizeImageGeneration(
  recipeId: number,
  userId: string,
  buffer: Buffer
): Promise<NextResponse | null> {
  try {
    await saveImage(recipeId, buffer);
    await prisma.$transaction([
      prisma.recipe.update({
        where: { id: recipeId },
        data: { imageGeneratingAt: null },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { lastImageGeneratedAt: new Date() },
      }),
    ]);
    return null;
  } catch {
    await releaseImageGenerationLock(recipeId);
    return NextResponse.json({ error: "Failed to save generated image" }, { status: 500 });
  }
}
