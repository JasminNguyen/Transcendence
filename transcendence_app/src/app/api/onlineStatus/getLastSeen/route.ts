import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authCookie";
import isUserOnline from "@/lib/onlineStatus";

/**
 * Returns the requested user's last seen timestamp and derived online state.
 */
export async function GET(req: Request) {
  const loggedInUser = await getAuthenticatedUser();

  if (!loggedInUser) {
    return NextResponse.json({ error: "Unauthorized user" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url); // Extract the userId query parameter from the request URL. This identifies which user's online status we want to check.
  const userId = searchParams.get("userId"); // If no userId is provided, return a 400 Bad Request error since we don't know which user's status to check.

  if (!userId) {
    return NextResponse.json({ error: "Missing userId query parameter" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      lastSeenAt: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    userId: user.id,
    lastSeenAt: user.lastSeenAt?.toISOString() ?? null,
    isOnline: isUserOnline(user.lastSeenAt),
  });
}
