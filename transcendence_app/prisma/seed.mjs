import { seedRecipes } from "./seeds/recipes.mjs";
import { prisma } from "./seeds/client.mjs";
import { wipe, WIPE_DB } from "./seeds/wipe.mjs"
import { logStat } from "./seeds/logStat.mjs";


async function main() {
  if (WIPE_DB) {
    console.log("🧹 Wiping DB (dev only)...");
    await wipe();
  }
  await prisma.$transaction(async () => {
    await seedRecipes();
  });
  await logStat();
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
