import { prisma } from "./client.mjs";

/**
 * In dev, it's often useful to wipe & reseed.
 * Wiping is disabled by default; set WIPE_DB=true in env to enable wiping.
 */
export const WIPE_DB = process.env.WIPE_DB === "true";

export async function wipe() {
  // Order matters because of foreign keys:
  // RecipeIngredient references Recipe + Ingredient
  await prisma.recipeTag.deleteMany();
  await prisma.recipeIngredient.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.ingredient.deleteMany();
  await prisma.tag.deleteMany();
}


