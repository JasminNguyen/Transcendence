import { prisma } from "@/lib/prisma";
import { DraftStatus } from "@prisma/client";

/**
 * Checks whether the user has exceeded their daily AI request quota.
 * Counts non-FAILED drafts created today (since midnight local time).
 */
export async function checkDailyRateLimit(
  userId: number,
  limit: number
): Promise<{ exceeded: boolean; resetAt: Date }> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const count = await prisma.recipeDraft.count({
    where: {
      rawInput: { createdById: userId },
      createdAt: { gte: startOfDay },
      status: { not: DraftStatus.FAILED },
    },
  });

  const resetAt = new Date(startOfDay);
  resetAt.setDate(resetAt.getDate() + 1);

  return { exceeded: count >= limit, resetAt };
}
