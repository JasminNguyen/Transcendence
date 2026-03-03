import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

/**
 * In dev, it's often useful to wipe & reseed.
 * Wiping is disabled by default; set WIPE_DB=true in env to enable wiping.
 */
const WIPE_DB = process.env.WIPE_DB === "true";

async function wipe() {
  // Order matters because of foreign keys:
  // RecipeIngredient references Recipe + Ingredient
  await prisma.recipeIngredient.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.ingredient.deleteMany();
}

async function seedRecipeTomatoPasta() {
  // If you want "idempotent": choose a stable unique key.
  // You currently don't have a unique slug, so we use name+author as a lookup heuristic.
  const existing = await prisma.recipe.findFirst({
    where: { name: "Tomato Pasta", author: "Seed" },
    select: { id: true },
  });

  if (existing) {
    console.log(`↩︎ Recipe already exists (id=${existing.id}): Tomato Pasta`);
    return existing.id;
  }

  const created = await prisma.recipe.create({
    data: {
      name: "Tomato Pasta",
      author: "Seed",
      descShort: "Quick pasta with tomato sauce.",
      desc: "Boil pasta, make a quick tomato-garlic sauce, combine and serve.",
      imageCount: 1,
	  servings: 2,
      ingredientsRaw: {
        source: "seed",
        rawText: [
          "200 g pasta",
          "2 tomatoes",
          "1.5 tbsp olive oil",
          "1 clove garlic",
          "0.5 tsp salt",
          "black pepper (to taste)",
        ].join("\n"),
        meta: { servings: 2 },
      },

      ingredients: {
        create: [
          {
            position: 1,
            quantity: "200.000",
            unit: "g",
            ingredient: {
              connectOrCreate: {
                where: { name: "Pasta" },
                create: { name: "Pasta", category: "carb" },
              },
            },
          },
          {
            position: 2,
            quantity: "2.000",
            unit: "pcs",
            note: "diced",
            ingredient: {
              connectOrCreate: {
                where: { name: "Tomato" },
                create: { name: "Tomato", category: "vegetable" },
              },
            },
          },
          {
            position: 3,
            quantity: "1.500",
            unit: "tbsp",
            ingredient: {
              connectOrCreate: {
                where: { name: "Olive oil" },
                create: { name: "Olive oil", category: "fat" },
              },
            },
          },
          {
            position: 4,
            quantity: "1.000",
            unit: "clove",
            note: "minced",
            ingredient: {
              connectOrCreate: {
                where: { name: "Garlic" },
                create: { name: "Garlic", category: "vegetable" },
              },
            },
          },
          {
            position: 5,
            quantity: "0.500",
            unit: "tsp",
            ingredient: {
              connectOrCreate: {
                where: { name: "Salt" },
                create: { name: "Salt", category: "seasoning" },
              },
            },
          },
          {
            position: 6,
            quantity: null,
            unit: null,
            note: "to taste",
            ingredient: {
              connectOrCreate: {
                where: { name: "Black pepper" },
                create: { name: "Black pepper", category: "seasoning" },
              },
            },
          },
        ],
      },
    },
    select: { id: true },
  });
 

const chocolateCakeId = await prisma.recipe.create({
  data: {
    name: "Chocolate Cake",
    author: "Seed",
    descShort: "Rich and moist chocolate cake.",
    desc: "Mix cocoa, flour, sugar, eggs, bake and enjoy a decadent chocolate treat.",
    imageCount: 1,
    servings: 6,
  },
  select: { id: true },
});
const hamburgerId = await prisma.recipe.create({
  data: {
    name: "Hamburger",
    author: "Seed",
    descShort: "Classic beef burger with toppings.",
    desc: "Grill beef patty, assemble with bun, lettuce, tomato, cheese, and condiments.",
    imageCount: 1,
    servings: 1,
  },
  select: { id: true },
});

const caesarSaladId = await prisma.recipe.create({
  data: {
    name: "Caesar Salad",
    author: "Seed",
    descShort: "Crisp romaine lettuce with creamy Caesar dressing.",
    desc: "Toss romaine, croutons, and parmesan with Caesar dressing for a refreshing salad.",
    imageCount: 1,
    servings: 2,
  },
  select: { id: true },
});

const pancakesId = await prisma.recipe.create({
  data: {
    name: "Pancakes",
    author: "Seed",
    descShort: "Fluffy breakfast pancakes with syrup.",
    desc: "Mix flour, milk, eggs, cook on a griddle, and serve with maple syrup.",
    imageCount: 1,
    servings: 4,
  },
  select: { id: true },
});

return [created.id, chocolateCakeId.id, hamburgerId.id, caesarSaladId.id, pancakesId.id ];
}

async function main() {
  if (WIPE_DB) {
    console.log("🧹 Wiping DB (dev only)...");
    await wipe();
  }

  // Wrap seed steps in a transaction so you don't get partial data if something fails
  await prisma.$transaction(async () => {
    await seedRecipeTomatoPasta();
  });

  // Quick stats
  const [recipes, ingredients, joins] = await Promise.all([
    prisma.recipe.count(),
    prisma.ingredient.count(),
    prisma.recipeIngredient.count(),
  ])

  console.log(`📦 Seed done. Recipes=${recipes} Ingredients=${ingredients} Links=${joins}`);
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
