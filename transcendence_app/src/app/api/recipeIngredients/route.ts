import { prisma } from "@/lib/prisma";                                                                                
import { NextResponse } from "next/server"; 
import { buildWhere, buildSelect } from "./builders.ts"


export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const where = buildWhere(searchParams) ?? {};
  const select = buildSelect();

  const recipeIngredients = await prisma.recipeIngredient.findMany({
    where,
    orderBy: { position: "asc" },
    select,
  });

  return NextResponse.json(recipeIngredients);
}
