import { prisma } from "@/lib/prisma";

export type RecipeForPrompt = {
  name: string;
  desc: string | null;
  ingredients: { ingredient: { name: string } }[];
  steps: { text: string }[];
};

/** Fetches recipe data needed to build the image prompt. Returns null if the recipe does not exist. */
export async function fetchRecipe(recipeId: number): Promise<RecipeForPrompt | null> {
  return prisma.recipe.findUnique({
    where: { id: recipeId },
    select: {
      name: true,
      desc: true,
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
}
