import { prisma } from "@/lib/prisma";

export async function fetchRecipe(recipeId: number) {
  return prisma.recipe.findUnique({
    where: { id: recipeId },
    select: { name: true, desc: true },
  });
}
