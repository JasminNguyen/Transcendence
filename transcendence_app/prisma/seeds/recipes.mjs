import { prisma } from "../tools/client.mjs";
import fs from "fs";
import { buildRecipeData } from "./helpers/helperRecipes.mjs";

export async function seedRecipes() {
  const data = JSON.parse(fs.readFileSync("./prisma/seeds/srcs/recipes.json", "utf-8"));
  const existing = await prisma.recipe.findFirst({
    where: { name: "Tomato Pasta" },
    select: { id: true },
  });
  if (existing) {
    console.log(`↩︎ Recipes already seeded`);
    return false;
  }
  const firstUser = await prisma.user.findFirst({ select: { id: true } });
  if (!firstUser) throw new Error("No users found — seed users before recipes");
  for (const r of data) {
    await prisma.recipe.create({ data: buildRecipeData(r, firstUser.id) });
  }

  console.log("recipes seeded");
  return true;
}
