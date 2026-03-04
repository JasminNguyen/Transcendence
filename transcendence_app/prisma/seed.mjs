import { seedRecipes } from "./seeds/recipes.mjs";
import { seedIngredients } from "./seeds/ingredients.mjs";
import { prisma } from "./tools/client.mjs";
import { wipe, WIPE_DB } from "./tools/wipe.mjs"
import { logStat } from "./tools/logStat.mjs";

async function main() {
  if (WIPE_DB) {
    console.log("🧹 Wiping DB (dev only)...");
    await wipe();
  }

  const ingredient_created = await prisma.$transaction(async () => {
    return await seedIngredients();
  });

  const created = await prisma.$transaction(async () => {
    return await seedRecipes();
  });

/*
   if (ingredient_created)
    {
        
    }
*/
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
