/**
 * Shared search-state hook for the user-browser page.
 * It provides the controlled search term used by `UserBrowserView` and `FriendsFinder`.
 */
import { useState } from "react";

/**
 * Stores and exposes the current friends search term.
 * This is a React custom hook (useState-based), not a Next.js-specific API.
 * In a Next.js App Router project, it must be used from a Client Component.
 * @returns The current search term and its setter function.
 */
export function useFriendsFinderState() {
  const [searchTerm, setSearchTerm] = useState("");
  const where: Record<string> | undefined = buildWhere(searchTerm);

  return {
    searchTerm,
    setSearchTerm,
    where,
  };
}


function buildWhere(
  searchTerm: string
): Record<string> {
  const where: Record<string> = {};

  if (searchTerm) where.name = { contains: searchTerm, mode: "insensitive" };

  return Object.keys(where).length ? where : undefined;
}
