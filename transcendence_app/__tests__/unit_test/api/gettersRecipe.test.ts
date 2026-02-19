import { getRecipesWithCondition } from "../../../src/lib/recipes/server_side/gettersRecipe";


describe("test getRecipesWithCondition",() => {

	test("no conditions", async () => {
		const recipes = await getRecipesWithCondition({fields: "", where: {}});
		expect(recipes.length).toBeGreaterThan(0);
		expect(Object.keys(recipes[0]).length).toBe(10);
	});

	 afterAll(async () => {
   		 await prisma.$disconnect();
  	});
});
