/**
 * Recipes API route.
 * Parses query parameters and returns filtered recipe data with pagination metadata.
 */
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { DraftRecipe } from "@/lib/recipe/draftGenerator.types";
import { NextResponse } from "next/server";
import { buildSelect, buildWhere, buildPagination, buildOrderBy } from "./builders";
import { controlFields, errorInput } from "./control";

/**
 * Handles GET requests for recipes.
 * @param req Incoming HTTP request containing recipe query parameters.
 * @returns JSON response with recipes and total count, or an input error response.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const select = buildSelect(searchParams.get("fields"));
  const where = buildWhere(searchParams);
  const { skip, take } = buildPagination(searchParams);
  const orderBy = buildOrderBy(searchParams);

  if (!controlFields(select, where)) return errorInput();
  const recipes = await prisma.recipe.findMany({
    select,
    where,
    orderBy,
    skip,
    take,
  });

  const total = await prisma.recipe.count({ where });

  return NextResponse.json({ recipes, total });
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
