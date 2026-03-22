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

import { fetchUsers } from "./usersApi";
import { useState, useEffect } from "react";
import type { Prisma, User } from "@prisma/client";

/**
 * Customized where-filter type for field selection and filtering.
 * Instead of using the Prisma.UserWhereInput directly, it serves to 
 * (1) reduce complexity of client API options (Prisma.UserWhereInput allows a huge query language) and
 * (2) avoid exposing Prisma types to the client API surface.
 * 
 * These are the only kinds of filters the client API supports
 */
export type UserWhereCondition =
  | string
  | {
    equals?: string;
    contains?: string;
  };

/**
 * Options accepted by `useUsers` for field selection and filtering.
 * 
 * K extends keyof User means that selected fields must be valid
 * property names from the User type.
 * 
 */
type UseUsersOptions<K extends keyof User> = {
  selectedFields?: K[];
  userWhere?: Partial<Record<keyof User, UserWhereCondition>>;
};

/**
 * State returned by `useUsers`.
 * Partial<User> means all properties of User are optional,
 * as the hook allows field selection (==selectedFields),
 * hence only the fields of the user are returned that are required
 * by selectedFields
 */
type UseUsersResult = {
  users: Partial<User>[];
  total: number;
  loading: boolean;
  error: Error | null;
};

/**
 * Loads users whenever query options change.
 *
 * @param options Optional field selection and where-filter options.
 * @returns Current users list, total count, loading flag, and possible error.
 */
export default function useUsers<K extends keyof User>(options?: UseUsersOptions<K>): UseUsersResult {
  const [users, setUsers] = useState<Partial<User>[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  //if options exists, stringify it, otherwise stringify an empty object
  const optionsKey = JSON.stringify(options ?? {});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { users: fetchedUsers, total: fetchedTotal } = await fetchUsers(options);

        if (!cancelled) {
          setUsers(fetchedUsers);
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

  return { users, total, loading, error };
}