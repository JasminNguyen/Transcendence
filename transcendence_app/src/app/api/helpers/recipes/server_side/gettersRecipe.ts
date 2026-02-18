import { prisma } from "@/lib/prisma";
import type { Recipe, Prisma } from "@prisma/client";
/*goal : get recipes on server side components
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

/* goal : get recipes with condition on server side component
 * await getRecipesWithCondition({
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


/* To consider for next commit : this function can get any table in the database HAVE TO BE TEST
 *
 *
type TableClient<T> = {
  findMany: (args: {
    select?: Record<keyof T, boolean>;
    where?: any;
    orderBy?: any;
  }) => Promise<Partial<T>[]>;
};

export async function getWithCondition<
  TModel,
  TWhereInput
>(options: {
  table: TableClient<TModel>;        // e.g., prisma.recipe
  fields?: (keyof TModel)[];
  where?: TWhereInput;
  orderBy?: any;
}): Promise<Partial<TModel>[]> {
  const select = options.fields
    ? Object.fromEntries(options.fields.map(f => [f, true]))
    : undefined;

  return options.table.findMany({
    select,
    where: options.where,
    orderBy: options.orderBy ?? { id: "asc" },
  });
}

Usage examples:

For recipes:

const recipes = await getWithCondition({
  table: prisma.recipe,
  fields: ["id", "name"],
  where: { id: { gte: 1, lt: 6 } },
  orderBy: { name: "asc" },
});

For users:

const users = await getWithCondition({
  table: prisma.user,
  fields: ["id", "email"],
  where: { email: { contains: "@gmail.com" } },
});

*/
