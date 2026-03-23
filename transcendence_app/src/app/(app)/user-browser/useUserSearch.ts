/**
 * Shared search-state hook for the user-browser page.
 * It provides the controlled search-term state used by `UserBrowserView` and `UserSearchInput`.
 */
import { useState } from "react";
import type { UserWhereCondition } from "@/lib/users/types";

const MAX_SEARCH_LENGTH = 50;

/**
 * Shape of the username filter value sent to the users API.
 * Example: `{ contains: "alex" }` means "username includes alex".
 */
type UsernameContainsFilter = {
  contains?: string;
};

/**
 * Full where-filter object used by this page.
 * - `undefined`: no filter, fetch all users.
 * - `{ username: ... }`: apply a username filter.
 *
 * `Extract<...>` keeps this local type aligned with the shared
 * `UserWhereCondition` contract from `lib/users/types`.
 */
export type UserWhere =
  | {
      username: Extract<UserWhereCondition, UsernameContainsFilter>;
    }
  | undefined;

/**
 * Stores and exposes the current user-search term.
 * This is a React custom hook (useState-based), not a Next.js-specific API.
 * In a Next.js App Router project, it must be used from a Client Component.
 * @returns The current search term, its setter function, and user filter object.
 */
export function useUserSearchState() {
  const [searchTerm, setRawSearchTerm] = useState("");
  const userWhere: UserWhere = buildUserWhere(searchTerm);

  // Keep client-side search input bounded to avoid oversized queries.
  function setSearchTerm(value: string) {
    setRawSearchTerm(value.slice(0, MAX_SEARCH_LENGTH));
  }

  return {
    searchTerm,
    setSearchTerm,
    userWhere,
  };
}

/**
 * This helper converts the search input into a Prisma-style `where` filter.
 * If the input is empty, it returns `undefined`, which means no username filter is applied.
 * If text is provided, it creates a trimmed `username contains ...` condition.
 * @param searchTerm The text typed by the user in the search field.
 * @returns A `where` object for username filtering, or `undefined` when empty.
 */
function buildUserWhere(searchTerm: string): UserWhere {
  const normalizedSearchTerm = searchTerm.trim();

  if (!normalizedSearchTerm) {
    return undefined;
  }

  return {
    username: { contains: normalizedSearchTerm },
  };
}
