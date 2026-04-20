import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export type RecipeForImageGeneration = {
  name: string;
  desc: string | null;
  ingredients: { ingredient: { name: string }; position: number | null }[];
  steps: { text: string }[];
};

/**
 * Fetches a recipe owned by the given user and validates it is eligible for image generation.
 * Returns the recipe data, or a NextResponse error if not found, unauthorized, or image already exists.
 */
export async function fetchRecipeEligibleForImageGeneration(
  recipeId: number,
  authorId: string
): Promise<RecipeForImageGeneration | NextResponse> {
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, authorId },
    select: {
      name: true,
      desc: true,
      imageCount: true,
      ingredients: {
        select: { ingredient: { select: { name: true } }, position: true },
        orderBy: { position: "asc" },
        take: 4,
      },
      steps: {
        select: { text: true },
        orderBy: { position: "asc" },
      },
    },
  });

  if (!recipe)
    return NextResponse.json({ error: "Recipe not found or not owned by user" }, { status: 404 });
  if ((recipe.imageCount ?? 0) > 0)
    return NextResponse.json({ error: "Image already exists" }, { status: 409 });

  return recipe;
}
