"use client";

/**
 * React hook for loading users from the client-side users API helper.
 *
 * This hook owns request lifecycle state (`loading`, `error`) and stores
 * normalized user data (`users`, `total`) returned by `fetchUsers`.
 *
 * TODO:
 * Think about a custom filter type instead of exposing Prisma types to the client API surface.
 * (Prisma.UserWhereInput)
 */

import { fetchFriendships } from "./friendBrowserApi";
import { useState, useEffect } from "react";
import type { User } from "@prisma/client";
import type { FriendWhereCondition } from "./types";

/**
 * Options accepted by `useFriendships` for field selection and filtering.
 *
 * K extends keyof User means that selected fields must be valid
 * property names from the User type.
 *
 */
type UseFriendshipOptions<K extends keyof User> = {
  selectedFields?: K[];
  friendWhere?: Partial<Record<keyof User, FriendWhereCondition>>;
  // scope?: "browse" | "all";
};

/**
 * State returned by `useFriendships`.
 * Partial<User> means all properties of User are optional,
 * as the hook allows field selection (==selectedFields),
 * hence only the fields of the user are returned that are required
 * by selectedFields
 */
type UseFriendshipResult = {
  friendships: Partial<User>[];
  total: number;
  loading: boolean;
  error: Error | null;
};

/**
 * Loads friendships whenever query options change.
 *
 * @param options Optional field selection and where-filter options.
 * @returns Current friendships list, total count, loading flag, and possible error.
 */
export default function useFriendship<K extends keyof User>(userId: string,
  options?: UseFriendshipOptions<K>
): UseFriendshipResult {
  const [friendships, setFriendships] = useState<Partial<User>[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  //if options exists, stringify it, otherwise stringify an empty object
  const optionsKey = JSON.stringify(options ?? {});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { users: fetchedFriendships, total: fetchedTotal } = await fetchFriendships(options);

        if (!cancelled) {
          setFriendships(fetchedFriendships);
          setTotal(fetchedTotal);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error("Unknown error"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    setLoading(true);
    load();

    // This is the cleanup function of the effect.
    // React runs it when: the component unmounts || or before the effect reruns because dependencies changed
    // Then if the old request resolves later, it won’t update state. It works as a simple anti-race / anti-stale-update pattern.
    return () => {
      cancelled = true;
    };
    // rerun the effect only when optionsKey changes
  }, [optionsKey]);

  return { friendships, total, loading, error };
}