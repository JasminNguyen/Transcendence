import { prisma } from "../../../../lib/prisma";
import { getRecipesWithCondition } from "../../../../lib/recipes/server_side/gettersRecipe";
import { getIngredients } from "../../../../lib/recipes/server_side/getterIngredients";
import { Recipe, Ingredient, RecipeStep } from "./types";

export interface RecipePageData {
  recipe: Recipe;
  ingredients: Ingredient[];
  steps: RecipeStep[];
}

export async function loadRecipePage(recipeId: number): Promise<RecipePageData | null> {
  const recipes = await getRecipesWithCondition({
    fields: ["id", "name", "descShort", "imageCount", "authorId"],
    where: { id: { equals: recipeId } },
  });

  const recipe = recipes[0];
  if (!recipe) return null;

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

  return { recipe, ingredients, steps: rawSteps };
}
