/**
 * Client-side API helpers for user browsing.
 *
 * This module 
 * (1) converts UI options into URL query parameters, 
 * (2) calls the users (API) endpoint, and 
 * (3) normalizes the response into a stable shape used by hooks and components.
 */

// this file only needs type information, not runtime values
import type { User } from "@prisma/client";
import type { UserWhereCondition } from "./useUsers";

/**
 * Input options accepted by user-fetch helpers.
 */
type UsersQueryOptions<K extends keyof User> = {
  selectedFields?: K[];
  userWhere?: Partial<Record<keyof User, UserWhereCondition>>;
};

/**
 * Normalized response returned by user-fetch helpers.
 */
type UsersApiResponse = { users: Partial<User>[]; total: number };

/**
 * Appends one where condition entry to URL query parameters.
 *
 * Query format follows the shared convention used by recipe helpers:
 * `where_field_operator=value`.
 *
 * @param params Mutable query parameter collection.
 * @param key Target field name.
 * @param value Field condition value (primitive or operator object), as it is unknown it must be checked before using it
 */
function appendWhereFilter(params: URLSearchParams, key: string, value: unknown) {
  if (typeof value === "object" && value !== null && "some" in value) {
    Object.entries((value as { some: Record<string, unknown> }).some).forEach(([op, val]) => {
      params.append(`where_${key}_${op}`, String(val));
    });
    return;
  }

  if (typeof value === "object" && value !== null) {
    Object.entries(value).forEach(([op, val]) => {
      params.append(`where_${key}_${op}`, String(val));
    });
    return;
  }

  params.append(`where_${key}`, String(value));
}

/**
 * Builds a users query string from selected fields and where filters.
 *
 * @param options Optional field selection and filter options.
 * @returns Encoded query string used for `/api/users` requests.
 */
export function buildUserQuery<K extends keyof User>(options?: UsersQueryOptions<K>) {
  const params = new URLSearchParams();

  if (options?.selectedFields) {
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
export async function fetchUsers<K extends keyof User>(
  options?: UsersQueryOptions<K>
): Promise<UsersApiResponse> {
  const query = buildUserQuery(options);
  const res = await fetch(`/api/users?${query}`);

  if (!res.ok) {
    throw new Error(`Failed to fetch users: ${res.status} ${res.statusText}`);
  }

  const data: unknown = await res.json();
  return normalizeUsersResponse(data);
}