import { prisma } from "@/lib/prisma";
import type { Prisma, Recipe } from "@prisma/client";

/*goal : get recipes on server side components
 *recipes = await getAllRecipes();
 */
export async function getAllRecipes() {
  const recipes = await prisma.recipe.findMany({
    orderBy: { id: "asc" },
  });
  return recipes;
}

/* goal : get recipes with condition on server side component
 * await getRecipesWithCondition({
  fields: ["name", "servings"],                              // flat scalar fields
  select: { authorUser: { select: { username: true } } },   // relations / nested selects
  where: { id: 1 }
});
*/
export async function getRecipesWithCondition<TSelect extends Prisma.RecipeSelect>(options: {
  fields?: (keyof Recipe)[];
  select?: TSelect;
  where?: Prisma.RecipeWhereInput;
  orderBy?: Prisma.RecipeOrderByWithRelationInput;
}) {
  const fieldsSelect = options.fields
    ? Object.fromEntries(options.fields.map((f) => [f, true]))
    : undefined;

  const finalSelect =
    fieldsSelect || options.select ? { ...fieldsSelect, ...options.select } : undefined;

  return prisma.recipe.findMany({
    select: finalSelect as TSelect | undefined,
    where: options.where,
    orderBy: options.orderBy ?? { id: "asc" },
  }) as Promise<Prisma.RecipeGetPayload<{ select: TSelect }>[]>;
}
