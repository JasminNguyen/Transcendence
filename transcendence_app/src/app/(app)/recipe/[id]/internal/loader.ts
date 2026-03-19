import { existsSync } from "fs";
import { join } from "path";
import { getRecipesWithCondition } from "../../../../../lib/recipes/server_side/gettersRecipe";
import { getIngredients } from "../../../../../lib/recipes/server_side/getterIngredients";
import { Recipe, Ingredient } from "./types";

export interface RecipePageData {
  recipe: Recipe;
  ingredients: Ingredient[];
  hasImage: boolean;
}

export async function loadRecipePage(recipeId: number): Promise<RecipePageData | null> {
  const recipes = await getRecipesWithCondition({
    fields: ["id", "name", "descShort", "desc", "imageCount", "author"],
    where: { id: { equals: recipeId } },
  });

  const recipe = recipes[0];
  if (!recipe) return null;

  const rawIngredients = await getIngredients(recipeId);
  const ingredients: Ingredient[] = rawIngredients.map((ing) => ({
    ...ing,
    quantity: ing.quantity !== null ? Number(ing.quantity) : null,
  }));

  const hasImage = existsSync(join(process.cwd(), "public", "recipes", String(recipeId), "0.webp"));

  return { recipe, ingredients, hasImage };
}
