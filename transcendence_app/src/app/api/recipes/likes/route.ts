import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authCookie";

/**
 * GET /api/recipes/likes
 *
 * Returns the list of recipe IDs liked by the authenticated user.
 */
export async function GET() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userWithLikes = await prisma.user.findUnique({
    where: { id: user.id },
    select: { likedRecipes: { select: { id: true } } },
  });

  const ids = userWithLikes?.likedRecipes.map((r) => r.id) ?? [];

  return NextResponse.json({ ids });
}
