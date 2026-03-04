import { prisma } from "./client.mjs";

export async function logStat()
{
  const [recipes, ingredients, joins] = await Promise.all([
    prisma.recipe.count(),
    prisma.ingredient.count(),
    prisma.recipeIngredient.count(),
  ]);
  console.log(`Seed done. Recipes=${recipes} Ingredients=${ingredients} Links=${joins}`);
}


