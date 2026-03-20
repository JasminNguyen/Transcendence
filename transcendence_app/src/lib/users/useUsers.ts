/**
 * this hook manages state and lifetime, fetching is done in file ./helpers.ts
 */

import { fetchUsers } from "./usersApi";
import { useState, useEffect } from "react";
import { Prisma } from "@prisma/client";
import type { User } from "@prisma/client";

interface UseUsersParams<K extends string> {
  selectedFields: K[];
  // userWhere: Record<string, WhereCondition> | undefined;
  userWhere: Prisma.UserWhereInput | undefined;
}

export default function useUsers<K extends string>(options: { 
  selectedFields?: K[] | undefined;
  userWhere?: Prisma.UserWhereInput | undefined;
}): {
    users: Partial<User>[];
    total: number;
    loading: boolean;
    error: Error | null;
  } {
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