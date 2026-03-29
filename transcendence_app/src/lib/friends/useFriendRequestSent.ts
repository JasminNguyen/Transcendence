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

import { useState, useEffect } from "react";
import type { User } from "@prisma/client";

/**
 * Normalized response returned by user-fetch helpers.
 */
type FriendsSentApiResponse = { users: Partial<User>[]; total: number };

/**
 * Normalizes API payloads into a stable `{ users, total }` shape.
 *
 * The users endpoint may return either:
 * - an array of users, or
 * - an object containing `users` and `total`.
 *
 * @param data Raw JSON payload from the server.
 * @returns Normalized users response object.
 * @throws Error when payload shape is not recognized.
 */
function normalizeFriendsSentResponse(data: unknown): FriendsSentApiResponse {
  if (Array.isArray(data)) {
    return { users: data as Partial<User>[], total: data.length };
  }

  if (
    data &&
    typeof data === "object" &&
    "users" in data &&
    Array.isArray((data as { users: unknown }).users) &&
    "total" in data &&
    typeof (data as { total: unknown }).total === "number"
  ) {
    return data as FriendsSentApiResponse;
  }

  throw new Error("Invalid response format from server");
}

/**
 * Fetches users from the API with optional selection and filtering.
 *
 * @param options Optional field selection and where filters.
 * @returns Promise resolving to normalized users and total count.
 * @throws Error when the HTTP request fails or payload format is invalid.
 */
async function fetchFriendRequestSent(): Promise<FriendsSentApiResponse> {
  const res = await fetch(`/api/friend-requests/sent`);

  if (!res.ok) {
    throw new Error(`Failed to fetch friend requests sent: ${res.status} ${res.statusText}`);
  }

  const data: unknown = await res.json();
  return normalizeFriendsSentResponse(data);
}


/**
 * State returned by `useFriendships`.
 * Partial<User> means all properties of User are optional,
 * as the hook allows field selection (==selectedFields),
 * hence only the fields of the user are returned that are required
 * by selectedFields
 */
type UseFriendRequestSentResult = {
  friendRequestsSent: Partial<User>[];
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
export default function useFriendRequestSent(
): UseFriendRequestSentResult {
  const [friendRequestsSent, setFriendRequestsSent] = useState<Partial<User>[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const { users: fetchedFriendRequestsSent, total: fetchedTotal } = await fetchFriendRequestSent();

          setFriendRequestsSent(fetchedFriendRequestsSent);
          setTotal(fetchedTotal);
          setError(null);
        }
      catch (err) {
          setError(err instanceof Error ? err : new Error("Unknown error"));
      } finally {
          setLoading(false);
        }
      }
      load();
    }, []); // No dependencies, runs once on mount
  return { friendRequestsSent, total, loading, error };
    }
