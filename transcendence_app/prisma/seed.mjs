import { seedRecipes } from "./seeds/recipes.mjs";
import { seedIngredients } from "./seeds/ingredients.mjs";
import { seedUsers } from "./seeds/users.mjs";
import { seedDietary } from "./seeds/dietary.mjs";
import { seedUnits, seedPreferredUnits } from "./seeds/seedUnits.mjs";
import { seedIngredientCategories } from "./seeds/seedIngredientCategories.mjs";
import { prisma } from "./tools/client.mjs";
import { wipe, WIPE_DB } from "./tools/wipe.mjs";
import { logStat } from "./tools/logStat.mjs";

async function main() {
  if (WIPE_DB) {
    console.log("🧹 Wiping DB (dev only)...");
    await wipe();
  }
  await prisma.$transaction(async () => {
    return await seedDietary();
  });

  await prisma.$transaction(async () => {
    return await seedUsers();
  });

  await prisma.$transaction(async () => {
    return await seedIngredients();
  });

  // Units must come before PreferredUnits (FK dependency).
  await seedUnits();
  await seedPreferredUnits();

  // Categories must come after Ingredients (back-fills categoryId).
  await seedIngredientCategories();

  const created = await prisma.$transaction(async () => {
    return await seedRecipes();
  });

  if (created) {
    await logStat();
  }
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:");
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
