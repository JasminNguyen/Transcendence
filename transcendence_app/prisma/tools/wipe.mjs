import { prisma } from "./client.mjs";

/**
 * In dev, it's often useful to wipe & reseed.
 * Wiping is disabled by default; set WIPE_DB=true in env to enable wiping.
 */
export const WIPE_DB = process.env.WIPE_DB === "true";

export async function wipe() {
  // Keep test/dev seeds deterministic by resetting auto-increment identities.
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "Session",
      "User",
      "RecipeIngredient",
      "Recipe",
      "Ingredient",
      "Dietary"
    RESTART IDENTITY CASCADE
  `);
}


