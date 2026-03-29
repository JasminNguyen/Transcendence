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

/**
 * One raw item returned by `GET /api/friend-requests/sent`.
 *
 * This mirrors the current API shape:
 * one friend-request row with a nested `receiver` user object.
 */
type FriendRequestSentApiItem = {
  id: string;
  createdAt: string;
  receiver: {
    id: string;
    username: string;
    email: string;
  };
};

/**
 * Normalized raw API response after validation.
 *
 * This type still reflects the API payload shape.
 */
type FriendsSentApiRawResponse = {
  friendRequestsSent: FriendRequestSentApiItem[];
  total: number;
};

/**
 * Flat row shape used by the client after mapping.
 *
 * This shape is easier to consume in table components because it removes the
 * nested `receiver` object from the API payload.
 */
type FriendRequestSentRow = {
  requestId: string;
  createdAt: string;
  receiverId: string;
  receiverUsername: string;
  receiverEmail: string;
};

/**
 * Mapped response returned by the fetch helper to the hook.
 */
type FriendsSentApiResponse = {
  friendRequestsSent: FriendRequestSentRow[];
  total: number;
};

/**
 * Normalizes API payloads into a stable `{ friendRequestsSent, total }` shape.
 *
 * This function validates the raw response structure coming from the API.
 * It does not flatten nested relation data. That transformation is handled
 * separately by `mapFriendRequestSentItemToRow`.
 *
 * @param data Raw JSON payload from the server.
 * @returns Normalized raw response object.
 * @throws Error when payload shape is not recognized.
 */
function normalizeFriendsSentResponse(data: unknown): FriendsSentApiRawResponse {
  if (Array.isArray(data)) {
    return { friendRequestsSent: data as FriendRequestSentApiItem[], total: data.length };
  }

  if (
    data &&
    typeof data === "object" &&
    "friendRequestsSent" in data &&
    Array.isArray((data as { friendRequestsSent: unknown }).friendRequestsSent) &&
    "total" in data &&
    typeof (data as { total: unknown }).total === "number"
  ) {
    return data as FriendsSentApiRawResponse;
  }

  throw new Error("Invalid response format from server");
}

function mapFriendRequestSentItemToRow(
  request: FriendRequestSentApiItem
): FriendRequestSentRow {
  return {
    requestId: request.id,
    receiverId: request.receiver.id,
    receiverUsername: request.receiver.username,
    receiverEmail: request.receiver.email,
    createdAt: request.createdAt,
  };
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
  const normalized = normalizeFriendsSentResponse(data);
  return {
    friendRequestsSent: normalized.friendRequestsSent.map(
      mapFriendRequestSentItemToRow
    ),
    total: normalized.total,
  };
}

/**
 * State returned by `useFriendRequestSent`.
 */
type UseFriendRequestSentResult = {
  friendRequestsSent: FriendRequestSentRow[];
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
export default function useFriendRequestSent(): UseFriendRequestSentResult {
  const [friendRequestsSent, setFriendRequestsSent] = useState<FriendRequestSentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const { friendRequestsSent: fetchedFriendRequestsSent, total: fetchedTotal } = await fetchFriendRequestSent();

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
