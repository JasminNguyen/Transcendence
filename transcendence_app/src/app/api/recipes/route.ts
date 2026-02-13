import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const recipes = await prisma.recipe.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(recipes); 
} 
