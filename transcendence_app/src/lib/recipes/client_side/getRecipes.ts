
import type { Recipe } from "@prisma/client";
import { fetchRecipes } from "./helpers";
import { WhereCondition } from "./useRecipes";
/*
  get data on client side. without the constrain from hook.
 *exp : getRecipes ({ fields: [ "id","name" ], where: { id: 1} })  
*/
export async function getRecipes<K extends keyof Recipe>(options?: {
  fields?: K[];
  where?: Record<string, WhereCondition>;
}): Promise<Partial<Recipe>[]> {
  try {
    const recipes = await fetchRecipes(options);
    return recipes;
  } catch (err) {
    console.error("Failed to fetch recipes:", err);
    return [];
  }
}
