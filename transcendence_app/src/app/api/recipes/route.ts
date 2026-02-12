import { prisma } from "@/lib/prisma";
import type { Recipe } from "@/lib/prisma/client";

export async function getRecipes(): Promise<Recipe[]> {
  return prisma.recipe.findMany({
    orderBy: { id: "asc" },
  });
}

export async function getRecipeById(id: number): Promise<Recipe | null> {
  return prisma.recipe.findUnique({
    where: { id },
  });
}
