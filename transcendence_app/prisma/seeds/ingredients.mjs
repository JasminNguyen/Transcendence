import { prisma } from "../tools/client.mjs";
import fs from "fs";

export async function seedIngredients() {
  
  const data = JSON.parse(fs.readFileSync("./prisma/seeds/srcs/ingredients.json", "utf-8"));
  const existing = await prisma.ingredient.findFirst({
    select: { id: true }
  });
  if (existing) {
    console.log(`↩︎ ingredients are already seeded`);
    return false;
  }
 
  await Promise.all(
    data.map((ing) =>
      prisma.ingredient.create({
        data: {
          name: ing.name,
          category: ing.category || null,
        },
      })
    )
  );
  return true;
}

