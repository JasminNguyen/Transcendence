import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminUser } from "@/lib/authCookie";

/**
 * GET /api/admin/users
 *
 * Returns all users with their roles and account information.
 * Restricted to admin users only.
 *
 * @returns JSON array of user objects, or an error payload.
 */
export async function GET() {
  const admin = await getAdminUser();

  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      role: true,
      country: true,
      city: true,
      createdAt: true,
    },
  });

  return NextResponse.json(users);
}
