/**
 * Recipes API route.
 * Parses query parameters and returns filtered recipe data with pagination metadata.
 */
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import type { DraftRecipe } from "@/lib/recipe/draftGenerator.types";
import { NextResponse } from "next/server";
import { buildSelect, buildWhere, buildPagination, buildOrderBy } from "./builders";
import { controlFields, errorInput } from "./control";
import { getAuthenticatedUser } from "@/lib/authCookie";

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
export async function POST(req: Request) {
  const { draftId } = await req.json();
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const draftRecord = await prisma.recipeDraft.findUnique({
    where: { id: draftId },
    include: { rawInput: true },
  });
  if (!draftRecord) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  if (draftRecord.rawInput.createdById !== user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const draft = draftRecord.draft as DraftRecipe;

  if (!draft.meta.title?.trim()) {
    return NextResponse.json({ error: "Draft has no title" }, { status: 400 });
  }
  const validIngredients = draft.ingredients.filter((i) => i.nameRaw?.trim());
  if (validIngredients.length === 0) {
    return NextResponse.json({ error: "Draft has no ingredients" }, { status: 400 });
  }

  const recipe = await prisma.recipe.create({
    data: {
      name: draft.meta.title.trim(),
      authorId: user.id,
      servings: draft.meta.servings ? parseInt(draft.meta.servings) || null : null,
      descShort: draft.meta.descShort ?? null,
    },
  });
  for (const [index, ing] of validIngredients.entries()) {
    const ingredient = await prisma.ingredient.upsert({
      where: { name: ing.nameRaw! },
      create: { name: ing.nameRaw! },
      update: {},
    });

    const qty = parseFloat(ing.quantityRaw ?? "");

    try {
      await prisma.recipeIngredient.create({
        data: {
          recipeId: recipe.id,
          ingredientId: ingredient.id,
          quantity: Number.isFinite(qty) ? qty : null,
          unit: ing.unitRaw ?? null,
          unitId: ing.resolvedUnitId ?? null,
          note: ing.noteRaw ?? null,
          position: index,
        },
      });
    } catch (e) {
      //@@unique([recipeId, ingredientId]) violation - duplicate, skip
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        continue;
      }
      throw e;
    }
  }
  const validSteps = draft.steps.filter((s) => s.text?.trim());
  if (validSteps.length > 0) {
    await prisma.recipeStep.createMany({
      data: validSteps.map((s, i) => ({
        recipeId: recipe.id,
        position: i,
        text: s.text.trim(),
      })),
    });
  }
  return NextResponse.json({ recipeId: recipe.id }, { status: 201 });
}
