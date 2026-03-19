/**
 * Shared search-state hook for the user-browser page.
 * It provides the controlled search-term state used by `UserBrowserView` and `UserSearchInput`.
 */
import { WhereCondition } from "@/lib/recipes/client_side/useRecipes";
import { useState } from "react";

export type UserWhere = Record<string, WhereCondition> | undefined;

/**
 * Stores and exposes the current user-search term.
 * This is a React custom hook (useState-based), not a Next.js-specific API.
 * In a Next.js App Router project, it must be used from a Client Component.
 * @returns The current search term, its setter function, and user filter object.
 */
export function useUserSearchState() {
  const [searchTerm, setSearchTerm] = useState("");
  const userWhere: UserWhere = buildUserWhere(searchTerm);

  return {
    searchTerm,
    setSearchTerm,
    userWhere,
  };
}

/**
 * This helper converts the search input into a Prisma-style `where` filter.
 * If the input is empty, it returns `undefined`, which means no username filter is applied.
 * If text is provided, it creates a case-insensitive `username contains ...` condition.
 * @param searchTerm The text typed by the user in the search field.
 * @returns A `where` object for username filtering, or `undefined` when empty.
 */
function buildUserWhere(searchTerm: string): UserWhere {
  const where: Record<string, WhereCondition> = {};

  if (searchTerm) where.username = { contains: searchTerm, mode: "insensitive" };

  return Object.keys(where).length ? where : undefined;
}
