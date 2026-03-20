"use client";

/**
 * React hook for loading users from the client-side users API helper.
 *
 * This hook owns request lifecycle state (`loading`, `error`) and stores
 * normalized user data (`users`, `total`) returned by `fetchUsers`.
 */

import { fetchUsers } from "./usersApi";
import { useState, useEffect } from "react";
import { Prisma } from "@prisma/client";
import type { User } from "@prisma/client";

/**
 * Options accepted by `useUsers` for field selection and filtering.
 */
type UseUsersOptions<K extends string> = {
  selectedFields?: K[];
  userWhere?: Prisma.UserWhereInput;
};

/**
 * State returned by `useUsers`.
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
export default function useUsers<K extends string>(options: UseUsersOptions<K>): UseUsersResult {
  const [users, setUsers] = useState<Partial<User>[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const optionsKey = JSON.stringify(options ?? {});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { users, total } = await fetchUsers(options);

        if (!cancelled) {
          setUsers(users);
          setTotal(total);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err as Error);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    setLoading(true);
    load();

    return () => {
      cancelled = true;
    };
  }, [optionsKey]);

  return {users, total, loading, error};
}