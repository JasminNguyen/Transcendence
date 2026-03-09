import { prisma } from "../tools/client.mjs";

// preferredDimension: the dimension used for display/suggestion when no explicit unit is known.
// COUNT covers discrete items (e.g. "2 apples"), VOLUME for pourable/spoonable, WEIGHT for solid bulk.
const CATEGORIES = [
  { name: "Spice",      preferredDimension: "VOLUME"       }, // tsp/tbsp idiomatic
  { name: "Nut",        preferredDimension: "WEIGHT"       }, // g/oz
  { name: "Seafood",    preferredDimension: "WEIGHT"       }, // g/lb
  { name: "Fruit",      preferredDimension: "COUNT"        }, // "2 apples", "1 lemon"
  { name: "Vegetables", preferredDimension: "COUNT"        }, // "1 onion", "2 carrots"
  { name: "Meat",       preferredDimension: "WEIGHT"       }, // g/lb
  { name: "Legume",     preferredDimension: "WEIGHT"       }, // g/cup (dry weight)
  { name: "Dairy",      preferredDimension: "VOLUME"       }, // ml/cup for liquids; butter edge case parked
  { name: "Carbs",      preferredDimension: "WEIGHT"       }, // g for flour/pasta/rice; tsp for sugar handled via Unit table
  { name: "Alcohol",    preferredDimension: "VOLUME"       }, // ml/cup
  { name: "Fat",        preferredDimension: "VOLUME"       }, // ml for oils; butter edge case parked
  { name: "Other",      preferredDimension: "WEIGHT"       }, // safe default
];

export async function seedIngredientCategories() {
  for (const cat of CATEGORIES) {
    await prisma.ingredientCategory.upsert({
      where:  { name: cat.name },
      update: { preferredDimension: cat.preferredDimension },
      create: cat,
    });
  }

  // Back-fill categoryId on existing Ingredient rows from the legacy category string.
  const categories = await prisma.ingredientCategory.findMany();
  const byName = Object.fromEntries(categories.map((c) => [c.name, c.id]));

  for (const [name, id] of Object.entries(byName)) {
    await prisma.ingredient.updateMany({
      where:  { category: name, categoryId: null },
      data:   { categoryId: id },
    });
  }

  console.log(`✔ IngredientCategories seeded (${CATEGORIES.length}), Ingredient.categoryId back-filled`);
}
