/**
 * Shared state hook for recipe-browser query controls.
 * Owns search/filter/sort/page state and produces derived query values for data fetching.
 */
import { useState } from "react";
import type { OrderBy } from "../RecipeDisplay";
import type { Recipe } from "@prisma/client";
import type { WhereCondition } from "@/lib/recipes/client_side/useRecipes";

/**
 * Creates controlled state used by selector inputs and recipe fetching.
 * Derives `maxPage` from the last known total, clamps the exposed page so it never exceeds
 * that max, and builds a Prisma-compatible `where` object from current filters.
 * @return Controlled state, setters, and derived query metadata used across the browser UI.
 */
export function useRecipeBrowser() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState<string | null>(null);
  const [showLikedOnly, setShowLikedOnly] = useState(false);
  const [myPreferenceOnly, setMyPreferenceOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [order, setOrder] = useState<OrderBy<keyof Recipe>>({ field: "name", direction: "asc" });
  const [totalRecipes, setTotalRecipes] = useState(0);

  const maxPage = Math.max(1, Math.ceil(totalRecipes / pageSize));
  const clampedPage = Math.min(page, maxPage);

  const where: Record<string, WhereCondition> | undefined = buildWhere(searchTerm, dietaryFilter);

  return {
    searchTerm,
    setSearchTerm,
    dietaryFilter,
    setDietaryFilter,
    showLikedOnly,
    setShowLikedOnly,
    myPreferenceOnly,
    setMyPreferenceOnly,
    page: clampedPage,
    setPage,
    pageSize,
    setPageSize,
    order,
    setOrder,
    totalRecipes,
    setTotalRecipes,
    maxPage,
    where,
  };
}

/**
 * Creates the query filter sent to recipe fetching based on active UI filters.
 * Adds a case-insensitive name search and/or dietary relation filter only when values exist,
 * returning `undefined` when no constraints are active so callers can skip unnecessary filters.
 * @param searchTerm User-entered recipe name text.
 * @param dietaryFilter Selected dietary tag, or `null` when no dietary filter is active.
 * @return A partial Prisma `where` object, or `undefined` when no filter is applied.
 */
function buildWhere(
  searchTerm: string,
  dietaryFilter: string | null
): Record<string, WhereCondition> | undefined {
  const where: Record<string, WhereCondition> = {};

  if (searchTerm) where.name = { contains: searchTerm, mode: "insensitive" };
  if (dietaryFilter) where.dietaries = { some: { name: dietaryFilter } };

  return Object.keys(where).length ? where : undefined;
}
