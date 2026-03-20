import { NextResponse } from "next/server";
import { register, activeSessionsGauge } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  // Update active sessions gauge before returning metrics
  try {
    const count = await prisma.session.count({
      where: { expiresAt: { gt: new Date() } },
    });
    activeSessionsGauge.set(count);
  } catch {
    // If DB query fails, leave the gauge at its last known value
  }

  const metrics = await register.metrics();
  return new NextResponse(metrics, {
    headers: { "Content-Type": register.contentType },
  });
}
