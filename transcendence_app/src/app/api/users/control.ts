/**
 * Query-validation helpers for `GET /api/users`.
 *
 * This module checks whether incoming query parameters use only allowed fields
 * and allowed Prisma operators. Validation happens before any database query,
 * which helps return clear `400` errors for invalid input.
 */

import { NextResponse } from "next/server";

/**
 * Fields clients are allowed to request in the `selectedFields` parameter.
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
 *
 * @param searchParams Parsed query parameters from the request URL.
 * @returns `true` when all requested fields are allowed.
 */
function controlSelectedFields(searchParams: URLSearchParams): boolean {
  const selectedFieldsParam = searchParams.get("selectedFields");
  if (!selectedFieldsParam) return true;

  const requestedFields = selectedFieldsParam
    .split(",")
    .map((field) => field.trim())
    .filter((field) => field.length > 0);

  if (requestedFields.length === 0) return true;

  return requestedFields.every((field) => VALID_USER_FIELDS.includes(field));
}

/**
 * Validates `where_*` fields and operators from query parameters.
 *
 * @param searchParams Parsed query parameters from the request URL.
 * @returns `true` when every field and operator is allowed.
 */
function controlWhere(searchParams: URLSearchParams): boolean {
  for (const [key] of searchParams.entries()) {
    if (!key.startsWith("where_")) continue;

    const [, field, ...operatorParts] = key.split("_");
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
  return NextResponse.json({ error: "Invalid fields requested" }, { status: 400 });
}
