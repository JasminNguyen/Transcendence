/**
 * Recipes API route.
 * Parses query parameters and returns filtered recipe data with pagination metadata.
 */
import { existsSync, mkdirSync } from "fs";
import { join } from "path";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import type { DraftRecipe } from "@/lib/recipe-input/draftGenerator.types";
import { NextResponse } from "next/server";
import { buildSelect, buildWhere, buildPagination, buildOrderBy } from "./builders";
import { controlFields, errorInput } from "./control";
import { getAuthenticatedUser } from "@/lib/authCookie";
import areUsersFriends from "@/lib/friends/server/areUsersFriends";
import { z } from "zod";

/**
 * Handles GET requests for recipes.
 * @param req Incoming HTTP request containing recipe query parameters.
 * @returns JSON response with recipes and total count, or an input error response.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const select = buildSelect(searchParams.get("fields"));
  const where = buildWhere(searchParams) ?? {};
  const { skip, take } = buildPagination(searchParams);
  const orderBy = buildOrderBy(searchParams);

  // Validate select/where before adding internal filters (likedBy is not a user-facing field)
  if (!controlFields(select, Object.keys(where).length > 0 ? where : undefined))
    return errorInput();

  const likedOnly = searchParams.get("likedOnly") === "true";
  const myPreferenceOnly = searchParams.get("myPreferenceOnly") === "true";
  const friendId = searchParams.get("friendId")?.trim() || null;

  // Fetch authenticated user once when needed by any user-specific filter.
  const user = likedOnly || myPreferenceOnly || friendId ? await getAuthenticatedUser() : null;

  // friendId is a dedicated friend-scoped filter. The API owns the friendship
  // check before applying it as an author filter.
  if (friendId) {
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isFriend = await areUsersFriends(user.id, friendId);
    if (!isFriend) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    where.authorId = { equals: friendId };
  }

  // likedOnly=true — filters to only the authenticated user's liked recipes
  if (likedOnly) {
    if (user) {
      where.likedBy = { some: { id: user.id } };
    }
  }

  // myPreferenceOnly=true — filters recipes matching at least one of user's dietary preferences
  if (myPreferenceOnly) {
    if (user) {
      const userWithDietaries = await prisma.user.findUnique({
        where: { id: user.id },
        select: { dietaries: { select: { id: true } } },
      });

      const hasPreferences = (userWithDietaries?.dietaries.length ?? 0) > 0;

      if (hasPreferences) {
        (where as Record<string, unknown>).dietaries = {
          some: {
            users: {
              some: { id: user.id },
            },
          },
        };
      } else {
        delete (where as Record<string, unknown>).dietaries;
      }
    }
  }

  const whereClause = Object.keys(where).length > 0 ? where : undefined;

  const recipes = await prisma.recipe.findMany({
    select,
    where: whereClause,
    orderBy,
    skip,
    take,
  });

  const total = await prisma.recipe.count({ where: whereClause });

  const recipesWithImageFlag = recipes.map((recipe) => {
    if (!("id" in recipe)) return recipe;
    const id = (recipe as { id: number }).id;
    return {
      ...recipe,
      imageExists: existsSync(join(process.cwd(), "public", "recipes", String(id), "0.webp")),
    };
  });

  return NextResponse.json({ recipes: recipesWithImageFlag, total });
}

const PublishBody = z.object({ draftId: z.string().min(1) });

/**
 * Parses a quantityRaw string to a number, handling decimals, simple fractions ("1/2"),
 * and mixed fractions ("2 1/2"). Returns null for empty or unparseable input.
 */
function parseQuantityRaw(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const mixed = raw.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return parseInt(mixed[1]) + parseInt(mixed[2]) / parseInt(mixed[3]);
  const fraction = raw.match(/^(\d+)\/(\d+)$/);
  if (fraction) return parseInt(fraction[1]) / parseInt(fraction[2]);
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * Creates the Recipe, RecipeIngredient, and RecipeStep rows within a transaction.
 * Duplicate ingredients (same recipeId + ingredientId) are silently skipped via P2002 catch.
 * @param tx Prisma transaction client.
 * @param draft Parsed DraftRecipe with title, servings, descShort, and step/ingredient data.
 * @param userId Author user ID for the new Recipe row.
 * @param ingredients Pre-resolved Ingredient rows (parallel to validIngredients by index).
 * @param validIngredients Filtered draft ingredients with a non-empty nameRaw.
 * @param validSteps Filtered draft steps with non-empty text.
 * @returns The created Recipe record.
 */
async function createRecipeInTransaction(
  tx: Prisma.TransactionClient,
  draft: DraftRecipe,
  userId: string,
  ingredients: { id: number }[],
  validIngredients: DraftRecipe["ingredients"],
  validSteps: DraftRecipe["steps"]
): Promise<{ id: number }> {
  const created = await tx.recipe.create({
    data: {
      name: draft.meta.title!.trim(),
      authorId: userId,
      servings: draft.meta.servings ? parseInt(draft.meta.servings) || null : null,
      descShort: draft.meta.descShort ?? null,
      imageCount: 0,
    },
  });

  for (const [index, ing] of validIngredients.entries()) {
    const qty = parseQuantityRaw(ing.quantityRaw);
    try {
      await tx.recipeIngredient.create({
        data: {
          recipeId: created.id,
          ingredientId: ingredients[index].id,
          quantity: qty,
          unitId: ing.resolvedUnitId ?? null,
          note: ing.noteRaw ?? null,
          position: index,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if ((e as Prisma.PrismaClientKnownRequestError).code === "P2002") continue;
      }
      throw e;
    }
  }

  if (validSteps.length > 0) {
    await tx.recipeStep.createMany({
      data: validSteps.map((s, i) => ({
        recipeId: created.id,
        position: i,
        text: s.text.trim(),
      })),
    });
  }

  return created;
}

/**
 * Publishes a completed RecipeDraft as a Recipe.
 * Creates Recipe, RecipeIngredient (one per valid ingredient), and RecipeStep rows atomically.
 * Duplicate ingredients (same recipeId + ingredientId) are silently skipped due to
 * the @@unique constraint — this is intentional, not an error.
 * Ingredients without a nameRaw and steps without text are filtered out before insertion.
 * @param req Request body: { draftId: string }
 * @returns 201 { recipeId } on success, 400 if draft has no title or no valid ingredients,
 *          401 if unauthenticated, 403 if not the draft owner, 404 if draft not found,
 *          409 if draft is not in COMPLETE status.
 */
export async function POST(req: Request) {
  const parsed = PublishBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  const { draftId } = parsed.data;

  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const draftRecord = await prisma.recipeDraft.findUnique({
    where: { id: draftId },
    include: { rawInput: true },
  });
  if (!draftRecord) return NextResponse.json({ error: "Draft not found" }, { status: 404 });

  if (draftRecord.rawInput.createdById !== user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (draftRecord.status !== "COMPLETE" || !draftRecord.draft)
    return NextResponse.json({ error: "Draft is not ready to publish" }, { status: 409 });

  const draft = draftRecord.draft as DraftRecipe;

  if (!draft.meta.title?.trim())
    return NextResponse.json({ error: "Draft has no title" }, { status: 400 });

  const validIngredients = draft.ingredients.filter((i) => i.nameRaw?.trim());
  if (validIngredients.length === 0)
    return NextResponse.json({ error: "Draft has no ingredients" }, { status: 400 });

  // Pre-resolve ingredients outside the transaction — upserts are idempotent
  const ingredients = await Promise.all(
    validIngredients.map((ing) => {
      const name = ing.nameRaw!.trim();
      return prisma.ingredient.upsert({ where: { name }, create: { name }, update: {} });
    })
  );

  const validSteps = draft.steps.filter((s) => s.text?.trim());

  const recipe = await prisma.$transaction((tx) =>
    createRecipeInTransaction(tx, draft, user.id, ingredients, validIngredients, validSteps)
  );

  try {
    mkdirSync(join(process.cwd(), "public", "recipes", String(recipe.id)), { recursive: true });
  } catch (error) {
    logger.error("Failed to create recipe directory:", { recipeId: recipe.id, error });
  }

  return NextResponse.json({ recipeId: recipe.id }, { status: 201 });
}
