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
  const johndoe = await prisma.user.findUnique({
    where: { email: "johndoe@example.com" },
    select: { id: true },
  });
  const eva = await prisma.user.findUnique({
    where: { email: "eva@example.com" },
    select: { id: true },
  });
  if (!johndoe) throw new Error("Seed user johndoe@example.com not found — seed users first");
  if (!eva) throw new Error("Seed user eva@example.com not found — seed users first");
  for (const [index, r] of data.entries()) {
    if (index % 2 === 0) {
      await prisma.recipe.create({ data: buildRecipeData(r, johndoe.id) });
    } else {
      await prisma.recipe.create({ data: buildRecipeData(r, eva.id) });
    }
  }

  console.log("recipes seeded");
  return true;
}
