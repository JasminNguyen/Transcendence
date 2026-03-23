/**
 * Query-validation helpers for `GET /api/users`.
 * (Backend validation for the GET query contract used by `useUsers` and `fetchUsers`.)
 *
 * This module checks whether incoming query parameters use only allowed fields
 * and allowed Prisma operators. Validation happens before any database query,
 * which helps return clear `400` errors for invalid input.
 */

import { NextResponse } from "next/server";

/**
 * Fields clients are allowed to request in the `selectedFields` parameter.
 * 
 * CONSIDER: if user model grows significantly, it could be worth using a Set for O(1) lookups instead of an array, 
 * especially since this validation runs on every request.
 */
export const VALID_USER_FIELDS = [
  "id",
  "name",
  "email",
  "username",
  "createdAt",
  "updatedAt",
  "dateOfBirth",
  "country",
  "city",
];

/**
 * Fields clients are allowed to filter through `where_*` query parameters.
 */
export const VALID_USER_WHERE_FIELDS = ["id", "name", "email", "username", "country", "city"];

/**
 * Prisma operators accepted by this endpoint for filtering.
 */
export const VALID_PRISMA_OPERATORS = ["equals", "contains", "gt", "gte", "lt", "lte", "mode"];

/**
 * Validates the `selectedFields` query parameter.
 * If client sends empty fields, the behaviour is lenient
 * If client sends wrong fields, the return value is false, which leads to a 400 response in the route handler.
 *
 * @param searchParams Parsed query parameters from the request URL.
 * @returns `true` when all requested fields are allowed.
 */
function controlSelectedFields(searchParams: URLSearchParams): boolean {
  const selectedFieldsParam = searchParams.get("selectedFields");
  if (!selectedFieldsParam) return true;

  const requestedFields = selectedFieldsParam
    .split(",")
    .map((field) => field.trim()) //remove whitespace from the beginning and end of each field
    .filter((field) => field.length > 0); // remove empty fields (e.g., from ",,") after trimming

  if (requestedFields.length === 0) return true;

  return requestedFields.every((field) => VALID_USER_FIELDS.includes(field));
}

/**
 * Validates `where_*` fields and operators from query parameters.
 * It only only validates filter-style parameters that start with `where_`, ignoring any other query parameters.
 *
 * @param searchParams Parsed query parameters from the request URL.
 * @returns `true` when every field and operator is allowed.
 */
function controlWhere(searchParams: URLSearchParams): boolean {
  for (const [key] of searchParams.entries()) {
    if (!key.startsWith("where_")) continue;

    const [, field, ...operatorParts] = key.split("_"); // ignores the "where" prefix and splits the rest into field and operator parts
    if (!field || !VALID_USER_WHERE_FIELDS.includes(field)) {
      return false;
    }

    const operator = operatorParts.join("_");
    if (operator && !VALID_PRISMA_OPERATORS.includes(operator)) {
      return false;
    }
  }

  return true;
}

/**
 * Runs all query validations for `GET /api/users`.
 *
 * @param searchParams Parsed query parameters from the request URL.
 * @returns `true` when query parameters are valid.
 */
export function controlQuery(searchParams: URLSearchParams): boolean {
  return controlSelectedFields(searchParams) && controlWhere(searchParams);
}

/**
 * Builds a standardized invalid-input response for users API requests.
 *
 * @returns HTTP 400 response with a consistent validation error payload.
 */
export function errorInput() {
  return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
}
