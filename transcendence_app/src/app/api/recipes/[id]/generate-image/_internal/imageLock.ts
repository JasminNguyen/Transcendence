import { prisma } from "@/lib/prisma";

// A lock is considered stale if the generation started more than 10 minutes ago
// (covers server crash / killed process scenarios)
const STALE_LOCK_THRESHOLD_MS = 10 * 60 * 1000;

/**
 * Atomically claims the image generation slot for a recipe.
 * Returns true if the lock was acquired, false if another generation is already in progress
 * or the recipe already has an image.
 * A lock older than STALE_LOCK_THRESHOLD_MS is treated as stale and can be re-acquired.
 */
export async function acquireImageGenerationLock(recipeId: number, authorId: string): Promise<boolean> {
  const staleThreshold = new Date(Date.now() - STALE_LOCK_THRESHOLD_MS);
  const result = await prisma.recipe.updateMany({
    where: {
      id: recipeId,
      authorId,
      imageCount: 0,
      OR: [
        { imageGeneratingAt: null },
        { imageGeneratingAt: { lt: staleThreshold } },
      ],
    },
    data: { imageGeneratingAt: new Date() },
  });
  return result.count === 1;
}

export async function releaseImageGenerationLock(recipeId: number): Promise<void> {
  await prisma.recipe.update({
    where: { id: recipeId },
    data: { imageGeneratingAt: null },
  });
}
