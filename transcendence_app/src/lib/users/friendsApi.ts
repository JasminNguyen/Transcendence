import type { User } from "@prisma/client";

/**
 * Normalized response returned by user-fetch helpers.
 */
type FriendsApiResponse = { users: Partial<User>[]; total: number };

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
function normalizeUsersResponse(data: unknown): FriendsApiResponse {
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
    return data as FriendsApiResponse;
  }

  throw new Error("Invalid response format from server");
}

/**
 * Fetches friends from the API with optional selection and filtering.
 *
 * @param 
 * @returns Promise resolving to normalized friends and total count.
 * @throws Error when the HTTP request fails or payload format is invalid.
 */
export async function unselectFriends(
  users: Partial<User>[],
  total: number,
  userId: string
): Promise<FriendsApiResponse> {
    for (const user of users) {
      if (!user.id) {
        throw new Error("User object is missing 'id' property");
      }
      const query = buildFriendsQuery(userId, user.id);
      const res = await fetch(`/api/users?${query}`);
      if (!res.ok) {
            users.reduce((acc, user) => {
                if (user.id) {
                    acc.push(user);
                }
                return acc;
            }
  }

  const data: unknown = await res.json();
  return normalizeUsersResponse(data);
}
}