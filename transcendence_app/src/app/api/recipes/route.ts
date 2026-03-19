/**
 * Recipes API route.
 * Parses query parameters and returns filtered recipe data with pagination metadata.
 */
import { existsSync } from "fs";
import { join } from "path";
import { prisma } from "@/lib/prisma";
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
  const where = buildWhere(searchParams) ?? {};
  const { skip, take } = buildPagination(searchParams);
  const orderBy = buildOrderBy(searchParams);

  // Validate select/where before adding internal filters (likedBy is not a user-facing field)
  if (!controlFields(select, Object.keys(where).length > 0 ? where : undefined))
    return errorInput();

  const likedOnly = searchParams.get("likedOnly") === "true";
  const myPreferenceOnly = searchParams.get("myPreferenceOnly") === "true";

  // Fetch authenticated user once when needed by any filter
  const user = likedOnly || myPreferenceOnly ? await getAuthenticatedUser() : null;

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
