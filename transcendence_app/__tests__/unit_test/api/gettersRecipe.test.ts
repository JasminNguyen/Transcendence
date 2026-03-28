import { getRecipesWithCondition } from "../../../src/lib/recipes/server_side/gettersRecipe";
import { prisma } from "@/lib/prisma";

describe("test getRecipesWithCondition", () => {
  test("no conditions", async () => {
    const recipes = await getRecipesWithCondition({ fields: undefined, where: undefined });
    expect(recipes.length).toBeGreaterThan(0);
    expect(Object.keys(recipes[0]).length).toBeGreaterThan(0);
  });

  test("single field select", async () => {
    const recipes = await getRecipesWithCondition({ fields: ["id"], where: {} });
    expect(recipes.length).toBeGreaterThan(0);
    expect(Object.keys(recipes[0]).length).toBe(1);
  });

  test("multi field select", async () => {
    const recipes = await getRecipesWithCondition({ fields: ["id", "name"], where: {} });
    expect(recipes.length).toBeGreaterThan(0);
    expect(Object.keys(recipes[0]).length).toBe(2);
  });

  test("where condition", async () => {
    const recipes = await getRecipesWithCondition({ fields: undefined, where: { id: { lt: 5 } } });
    expect(recipes.length).toBeGreaterThan(0);
    expect(Object.keys(recipes[0]).length).toBe(10);
  });

  test("two where condition", async () => {
    const recipes = await getRecipesWithCondition({
      fields: undefined,
      where: {
        id: { lt: 5 },
        authorId: { equals: "nonexistent-id" },
      },
    });
    expect(recipes.length).toBe(0);
  });

  test("two where condition on one field", async () => {
    const recipes = await getRecipesWithCondition({
      fields: undefined,
      where: {
        id: {
          lt: 5,
          gte: 1,
        },
      },
    });
    expect(recipes.length).toBeGreaterThan(0);
    expect(recipes[0].id).toBe(1);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });
});
