import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DAILY_LIMIT_MS = 24 * 60 * 60 * 1000;

/**
 * Checks whether the user has already generated an image within the past 24 hours.
 * Returns a NextResponse error if the daily limit is reached, or null if the user is allowed to proceed.
 */
export async function checkDailyImageGenerationLimit(userId: string): Promise<NextResponse | null> {
  const since = new Date(Date.now() - DAILY_LIMIT_MS);
  const userData = await prisma.user.findUnique({
    where: { id: userId },
    select: { lastImageGeneratedAt: true },
  });
  if (userData?.lastImageGeneratedAt && userData.lastImageGeneratedAt >= since) {
    return NextResponse.json({ error: "Daily generation limit reached (1/day)" }, { status: 429 });
  }
  return null;
}
