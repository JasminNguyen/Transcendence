import { prisma } from "@/lib/prisma";

/*
 *recipes = await getAllRecipes();
*/
export async function getAllRecipes()
{
	const recipes = await prisma.recipe.findMany(
		{
			orderBy: { id: "asc" },
		});
	return recipes;
}

/* exemple : 
 * await getRecipes({
  fields: ["name", "servings"],
  where: { id: 1 }
});
*/
export async function getRecipesWithCondition<
  K extends keyof Recipe
>(options: {
  fields?: K[];
  where?: Prisma.RecipeWhereInput;
  orderBy?: Prisma.RecipeOrderByWithRelationInput;
}) {

  const select = options.fields
    ? Object.fromEntries(options.fields.map(f => [f, true]))
    : undefined;

  return prisma.recipe.findMany({
    select,
    where: options.where,
    orderBy: options.orderBy ?? { id: "asc" },
  });
}

