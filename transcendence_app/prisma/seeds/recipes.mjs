import { prisma } from "../tools/client.mjs";
import fs from "fs";
import { buildRecipeData } from "./helpers/helperRecipes.mjs"

export async function seedRecipes() {
  const data = JSON.parse(
    fs.readFileSync("./prisma/seeds/srcs/recipes.json", "utf-8")
  );
  const existing = await prisma.recipe.findFirst({
    where: { name: "Tomato Pasta", author: "Seed" },
    select: { id: true },
  });
  if (existing) {
    console.log(`↩︎ Recipes already seeded`);
    return false;
  }

  await Promise.all(
    data.map((r) =>
      prisma.recipe.create({
        data: buildRecipeData(r),
      })
    )
  );
  console.log("recipes seeded");
  return true;
}
