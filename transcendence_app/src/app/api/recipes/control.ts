import { NextResponse } from "next/server";
import { SelectClause, WhereClause } from "./types";

export const VALID_RECIPE_FIELDS = [
  "id",
  "name",
  "authorId",
  "createdAt",
  "updatedAt",
  "desc",
  "descShort",
  "ingredientsRaw",
  "imageCount",
  "servings",
  "dietaries",
];

export const VALID_PRISMA_OPERATORS = [
  "equals",
  "contains",
  "gt",
  "gte",
  "lt",
  "lte",
  "mode",
  "some",
];

/**
 * Validates that all selected fields are allowed recipe fields.
 * @param select Requested select clause.
 * @returns True when every requested field is valid.
 */
function controlSelectField(select: SelectClause | undefined): boolean {
  if (!select || typeof select !== "object") return true;

  const requestedFields = Object.keys(select);
  return requestedFields.every((field) => VALID_RECIPE_FIELDS.includes(field));
}

/**
 * Validates that all where fields are allowed recipe fields.
 * @param where Requested where clause.
 * @returns True when every requested field is valid.
 */
function controlWhereField(where: WhereClause): boolean {
  if (!where || typeof where !== "object") return true;

  const requestedFields = Object.keys(where);
  return requestedFields.every((field) => VALID_RECIPE_FIELDS.includes(field));
}

/**
 * Validates that all operators of a where condition are allowed.
 * @param condition Condition object to validate.
 * @returns True when all operators are valid.
 */
function controlWhereCondition(condition: unknown): boolean {
  if (typeof condition !== "object" || condition === null) return true;

  const operators = Object.keys(condition);
  return operators.every((op) => VALID_PRISMA_OPERATORS.includes(op));
}

/**
 * Validates where conditions for each field in the where clause.
 * @param where Requested where clause.
 * @returns True when each field condition is valid.
 */
function controlWhereConditionForEachField(where: WhereClause): boolean {
  const fields = Object.keys(where);
  return fields.every((field) => controlWhereCondition(where[field]));
}

/**
 * Validates a full where clause.
 * @param where Requested where clause.
 * @returns True when fields and operators are valid.
 */
function controlWhere(where: WhereClause | null | undefined): boolean {
  if (!where) return true;
  if (!controlWhereField(where)) return false;
  if (!controlWhereConditionForEachField(where)) return false;
  return true;
}

/**
 * Validates select and where query objects.
 * @param select Requested select clause.
 * @param where Requested where clause.
 * @returns True when both select and where are valid.
 */
export function controlFields(
  select: SelectClause | undefined,
  where: WhereClause | undefined
): boolean {
  return controlSelectField(select) && controlWhere(where);
}

/**
 * Builds a standardized invalid-input response.
 * @returns HTTP 400 JSON response for invalid query fields.
 */
export function errorInput() {
  return NextResponse.json({ error: "Invalid fields requested" }, { status: 400 });
}
