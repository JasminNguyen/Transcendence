import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { buildSelect, buildWhere } from "./builders"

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
 console.log("where :", where);
  const recipes = await prisma.recipe.findMany({
    select,
    where,
    orderBy: { id: "asc" },
  });

  return NextResponse.json(recipes);
}

