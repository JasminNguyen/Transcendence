import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type UploadRecipe = { id: number; imageCount: number | null };

export async function getUploadRecipe(
  recipeId: number,
  userId: string
): Promise<UploadRecipe | NextResponse> {
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, authorId: userId },
    select: { id: true, imageCount: true },
  });
  if (!recipe) {
    return NextResponse.json({ error: "Recipe not found or not owned by user" }, { status: 404 });
  }
  return recipe;
}
