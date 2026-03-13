import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { DraftRecipe } from "@/lib/recipe/draftGenerator.types";
import { NextResponse } from "next/server";
import { buildSelect, buildWhere, buildPagination, buildOrderBy } from "./builders"
import { controlFields, errorInput } from "./control"

/*Goal: decript request and return asked data. 
 *
 * Handler => useRecipes() in /api/helpers/client_side/hookRecipes.ts 
 * 
 * select and where come from SQL keyword :
 * 	select represent the fields that you want.
 * 	where represent a condition
 * empty condition return the all recipe table.
*/
export async function GET(req: Request) 
{
  const { searchParams } = new URL(req.url);
  const select = buildSelect(searchParams.get("fields"));
  const where = buildWhere(searchParams);
  const { skip, take } = buildPagination(searchParams);
  const orderBy = buildOrderBy(searchParams);

  if (!controlFields(select, where))
    return errorInput(); 
  const recipes = await prisma.recipe.findMany({
    select,
    where,
    orderBy,
    skip,
    take,
  });
  
  const total = await prisma.recipe.count({ where });

  return NextResponse.json({recipes, total});
}

// POST /api/recipes - Publish new Recipe to database
export async function POST (req: Request) {
    const draftRecord = await prisma.DraftRecipe.findUnique({
    where: { draftId },
    include: { rawInput: true },
  });
  if (!draftRecord) {
	return NextResponse.json({ error: "Draft not found"}, {status: 404});
  }
  // ... publish logic
}