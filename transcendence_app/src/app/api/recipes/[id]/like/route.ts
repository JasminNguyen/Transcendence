import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authCookie";

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/recipes/[id]/like
 * Likes a recipe for the authenticated user.
 */
export async function POST(_req: Request, { params }: Params) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recipeId = Number((await params).id);
  if (isNaN(recipeId)) return NextResponse.json({ error: "Invalid recipe id" }, { status: 400 });

  const recipe = await prisma.recipe.findUnique({ where: { id: recipeId }, select: { id: true } });
  if (!recipe) return NextResponse.json({ error: "Recipe not found" }, { status: 404 });

  await prisma.user.update({
    where: { id: user.id },
    data: { likedRecipes: { connect: { id: recipeId } } },
  });

  return NextResponse.json({ liked: true });
}

/**
 * DELETE /api/recipes/[id]/like
 * Unlikes a recipe for the authenticated user.
 */
export async function DELETE(_req: Request, { params }: Params) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recipeId = Number((await params).id);
  if (isNaN(recipeId)) return NextResponse.json({ error: "Invalid recipe id" }, { status: 400 });

  const recipe = await prisma.recipe.findUnique({ where: { id: recipeId }, select: { id: true } });
  if (!recipe) return NextResponse.json({ error: "Recipe not found" }, { status: 404 });

  await prisma.user.update({
    where: { id: user.id },
    data: { likedRecipes: { disconnect: { id: recipeId } } },
  });

  return NextResponse.json({ liked: false });
}
