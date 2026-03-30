import { prisma } from "@/lib/prisma";
import { getRecipesWithCondition } from "@/lib/recipes/server_side/gettersRecipe";
import { getIngredients } from "@/lib/recipes/server_side/getterIngredients";
import { Recipe, Ingredient, RecipeStep } from "./types";

export interface RecipePageData {
  recipe: Recipe;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  hasImage: boolean;
}

export async function loadRecipePage(recipeId: number): Promise<RecipePageData | null> {
  const results = await getRecipesWithCondition({
    select: {
      id: true,
      name: true,
      descShort: true,
      imageCount: true,
      authorId: true,
      authorUser: { select: { username: true } },
    },
    where: { id: recipeId },
  });

  const raw = results[0];
  if (!raw) return null;
  const recipe: Recipe = { ...raw, authorUsername: raw.authorUser.username };

  const [rawIngredients, rawSteps] = await Promise.all([
    getIngredients(recipeId),
    prisma.recipeStep.findMany({
      where: { recipeId },
      orderBy: { position: "asc" },
      select: { position: true, text: true },
    }),
  ]);

  const ingredients: Ingredient[] = rawIngredients.map((ing) => ({
    ...ing,
    quantity: ing.quantity !== null ? Number(ing.quantity) : null,
  }));

  return { recipe, ingredients, steps: rawSteps, hasImage: (recipe.imageCount ?? 0) > 0 };
}
