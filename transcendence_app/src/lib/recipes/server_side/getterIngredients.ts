// lib/recipes/server_side/gettersRecipeIngredients.ts

import { prisma } from "@/lib/prisma";

export async function getIngredients(recipeId: number) {
  return prisma.recipeIngredient.findMany({
    where: { recipeId },
    orderBy: { position: "asc" },
    select: {
      id: true,
      quantity: true,
      unit: true,
      note: true,
      position: true,
      ingredient: {
        select: {
          name: true,
        },
      },
    },
  });
}
