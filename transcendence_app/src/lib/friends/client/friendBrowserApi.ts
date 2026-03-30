/**
 * Client-side API helpers for user browsing.
 *
 * This module
 * (1) converts UI options into URL query parameters,
 * (2) calls the users (API) endpoint, and
 * (3) normalizes the response into a stable shape used by hooks and components.
 */

// this file only needs type information, not runtime values
import type { Friendship } from "@prisma/client";
import type { UserWhereCondition } from "../../users/types";
import type { User } from "@prisma/client";

/**
 * Input options accepted by user-fetch helpers.
 */
type UsersQueryOptions<K extends keyof User> = {
  selectedFields?: K[];
  userWhere?: Partial<Record<keyof User, UserWhereCondition>>;
  /**
   * Optional server-side query mode.
   * - "browse": hide self, friends, and pending requests (for /user-browser)
   * - "all": no extra server-side exclusions
   */
  scope?: "browse" | "all";
};

/**
 * Normalized response returned by user-fetch helpers.
 */
type UsersApiResponse = { friendships: Partial<Friendship>[]; total: number };

/**
 * Appends one where condition entry to URL query parameters.
 *
 *  * Supported query formats:
 * - where_field=value
 * - where_field_equals=value
 * - where_field_contains=value
 *
 * @param params Mutable query parameter collection.
 * @param key Target field name.
 * @param value Filter condition value, either a string or an object with operators (equals, contains).
 */
function appendWhereFilter(params: URLSearchParams, key: string, value: UserWhereCondition) {
  if (typeof value === "string") {
    params.append(`where_${key}`, value);
    return;
  }

  if (value.equals !== undefined) {
    params.append(`where_${key}_equals`, value.equals);
  }

  if (value.contains !== undefined) {
    params.append(`where_${key}_contains`, value.contains);
  }
}

/**
 * Builds a users query string from selected fields and where filters.
 *
 * @param options Optional field selection and filter options.
 * @returns Encoded query string used for `/api/users` requests.
 */
export function buildUserQuery<K extends keyof User>(options?: UsersQueryOptions<K>) {
  const params = new URLSearchParams();

  if (options?.scope) {
    params.append("scope", options.scope);
  }

  if (options?.selectedFields?.length) {
    params.append("selectedFields", options.selectedFields.join(","));
  }

  if (options?.userWhere) {
    Object.entries(options.userWhere).forEach(([key, value]) => {
      appendWhereFilter(params, key, value);
    });
  }

  return params.toString();
}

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
function normalizeUsersResponse(data: unknown): UsersApiResponse {
  if (Array.isArray(data)) {
    return { friendships: data as Partial<Friendship>[], total: data.length };
  }

  if (
    data &&
    typeof data === "object" &&
    "friendships" in data &&
    Array.isArray((data as { friendships: unknown }).friendships) &&
    "total" in data &&
    typeof (data as { total: unknown }).total === "number"
  ) {
    return data as UsersApiResponse;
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
export async function fetchFriendships<K extends keyof User>(
  options?: UsersQueryOptions<K>
): Promise<UsersApiResponse> {
  const query = buildUserQuery(options);
  const res = await fetch(`/api/friendship?${query}`);

  if (!res.ok) {
    throw new Error(`Failed to fetch friendships: ${res.status} ${res.statusText}`);
  }

  const data: unknown = await res.json();
  return normalizeUsersResponse(data);
}
