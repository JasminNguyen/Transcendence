import { prisma } from "@/lib/prisma";                                                                                
import { NextResponse } from "next/server"; 


export function buildWhere() {
  return undefined;
}



export async function GET() {

  const where = buildWhere() || {}                                                                           

  const recipeIngredients = await prisma.recipeIngredient.findMany({
    orderBy: { id: "asc" },
    select: {
      id: true,
      ingredientId: true,
      quantity: true,
      unit: true,
      note: true,
      position: true,
      ingredient: {
        select: {
          name: true,
        },
      },
    },
      where,
  });

  return NextResponse.json(recipeIngredients);
}
