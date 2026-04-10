import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authCookie";

/**
 * Updates the authenticated user's last seen timestamp to the current time.
 */
export async function POST() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized user" }, { status: 401 });
  }

  const now = new Date();

  await prisma.user.update({
    where: { id: user.id },
    data: { lastSeenAt: now },
  });

  return NextResponse.json({ ok: true, lastSeenAt: now.toISOString() });
}
