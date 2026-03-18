import { useState } from "react";
import type { OrderBy } from "../RecipeDisplay";
import type { Recipe } from "@prisma/client";
import type { WhereCondition } from "@/lib/recipes/client_side/useRecipes";

export function useRecipeBrowser() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState<string | null>(null);
  const [showLikedOnly, setShowLikedOnly] = useState(false);
  const [myPreferenceOnly, setMyPreferenceOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [order, setOrder] = useState<OrderBy<keyof Recipe>>({ field: "id", direction: "asc" });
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

function buildWhere(
  searchTerm: string,
  dietaryFilter: string | null
): Record<string, WhereCondition> | undefined {
  const where: Record<string, WhereCondition> = {};

  if (searchTerm) where.name = { contains: searchTerm, mode: "insensitive" };
  if (dietaryFilter) where.dietaries = { some: { name: dietaryFilter } };

  return Object.keys(where).length ? where : undefined;
}
