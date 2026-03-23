/**
 * Query-builder helpers for `GET /api/users`.
 *
 * This module transforms URL query parameters into Prisma-compatible objects:
 * - `selectedFields` -> Prisma `select`
 * - `where_*` params -> Prisma `where`
 *
 * Keeping this mapping logic in one place makes route handlers shorter,
 * easier to read, and easier to test.
 */

import { Prisma } from "@prisma/client";

/**
 * Default fields returned when the client does not request specific fields.
 */
const DEFAULT_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  username: true,
  createdAt: true,
} as const;

/**
 * Allowlist for fields accepted in the `selectedFields` query parameter.
 * a set is more efficient for lookups than an array, especially as the list grows.
 */
const ALLOWED_USER_SELECT_FIELDS = new Set([
  "id",
  "name",
  "email",
  "username",
  "createdAt",
  "updatedAt",
  "dateOfBirth",
  "country",
  "city",
]);

/**
 * Allowlist for fields accepted in `where_*` query parameters.
 */
const ALLOWED_WHERE_FIELDS = new Set(["id", "name", "email", "username", "country", "city"]);

/**
 * Builds a safe Prisma select object from the selectedFields query parameter.
 * Falls back to the default public user fields when no valid fields are requested.
 *
 * @param selectedFieldsParam Raw query value from `selectedFields`.
 * @returns A Prisma `select` object used by `prisma.user.findMany`.
 */
export function buildUserSelect(selectedFieldsParam: string | null): Prisma.UserSelect {
  if (!selectedFieldsParam) {
    return DEFAULT_USER_SELECT;
  }

  const fields = selectedFieldsParam
    .split(",")
    .map((field) => field.trim())
    .filter((field) => field.length > 0 && ALLOWED_USER_SELECT_FIELDS.has(field));

  if (fields.length === 0) {
    return DEFAULT_USER_SELECT;
  }

  return Object.fromEntries(fields.map((field) => [field, true])) as Prisma.UserSelect;
}

/**
 * Converts query string values to field-compatible primitives.
 * Currently only `id` is converted to a number when possible.
 *
 * @param field Target user field that receives the value.
 * @param value Raw query value as string.
 * @returns A value cast to the expected primitive type for the field.
 */
function castWhereValue(field: string, value: string): string | number {
  if (field === "id") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? value : parsed;
  }

  return value;
}

/**
 * Builds Prisma where filters from query keys using where_field_operator=value format.
 *
 * @param searchParams Parsed query parameters from the request URL.
 * @returns A Prisma `where` object, or `undefined` when no filters are provided.
 */
export function buildUserWhere(searchParams: URLSearchParams): Prisma.UserWhereInput | undefined {
  const where: Prisma.UserWhereInput = {};

  searchParams.forEach((value, key) => {
    if (!key.startsWith("where_")) {
      return;
    }

    const [, field, ...operatorParts] = key.split("_");
    if (!field || !ALLOWED_WHERE_FIELDS.has(field)) {
      return;
    }

    const operator = operatorParts.join("_");
    const castValue = castWhereValue(field, value);

    if (!operator) {
      (where as Record<string, unknown>)[field] = castValue;
      return;
    }

    const existing = (where as Record<string, unknown>)[field];
    const current =
      typeof existing === "object" && existing !== null
        ? (existing as Record<string, unknown>)
        : {};

    current[operator] = castValue;
    (where as Record<string, unknown>)[field] = current;
  });

  return Object.keys(where).length > 0 ? where : undefined;
}
