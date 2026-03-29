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
type FriendsReceivedApiResponse = {
  users: Partial<User>[];
  total: number;
};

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
function normalizeFriendsReceivedResponse(data: unknown): FriendsReceivedApiResponse {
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
    return data as FriendsReceivedApiResponse;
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
async function fetchFriendRequestReceived(): Promise<FriendsReceivedApiResponse> {
  const res = await fetch(`/api/friend-requests/received`);

  if (!res.ok) {
    throw new Error(`Failed to fetch friend requests received: ${res.status} ${res.statusText}`);
  }

  const data: unknown = await res.json();
  return normalizeFriendsReceivedResponse(data);
}

/**
 * State returned by `useFriendRequestReceived`.
 * Partial<User> means all properties of User are optional,
 * as the hook allows field selection (==selectedFields),
 * hence only the fields of the user are returned that are required
 * by selectedFields
 */
type UseFriendRequestReceivedResult = {
  friendRequestsReceived: Partial<User>[];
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
export default function useFriendRequestReceived(): UseFriendRequestReceivedResult {
  const [friendRequestsReceived, setFriendRequestsReceived] = useState<Partial<User>[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const { users: fetchedFriendRequestsReceived, total: fetchedTotal } = await fetchFriendRequestReceived();

          setFriendRequestsReceived(fetchedFriendRequestsReceived);
          setTotal(fetchedTotal);
          setError(null);
      } catch (err) {
          setError(err instanceof Error ? err : new Error("Unknown error"));
      } finally {
          setLoading(false);
        }
        load();
    }
    }, []); // No dependencies, runs once on mount

  return { friendRequestsReceived, total, loading, error };
}
