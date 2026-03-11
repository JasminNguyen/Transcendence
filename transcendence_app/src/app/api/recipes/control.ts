import { NextResponse } from "next/server";
import { SelectClause, WhereClause } from "./types";

export const VALID_RECIPE_FIELDS = [
  "id",
  "name",
  "author",
  "createdAt",
  "updatedAt",
  "desc",
  "descShort",
  "ingredientsRaw",
  "imageCount",
  "servings",
  "dietaries"
];

export const VALID_PRISMA_OPERATORS = [
  "equals",
  "contains",
  "gt",
  "gte",
  "lt",
  "lte",
  "mode",
  "some"
];

function controlSelectField(select: SelectClause | undefined): boolean {
  if (!select || typeof select !== "object")
    return true;
  
  const requestedFields = Object.keys(select);
  return requestedFields.every(field => VALID_RECIPE_FIELDS.includes(field));
}

function controlWhereField(where: WhereClause): boolean {
  if (!where || typeof where !== "object")
    return true;
  
  const requestedFields = Object.keys(where);
  return requestedFields.every(field => VALID_RECIPE_FIELDS.includes(field));
}

function controlWhereCondition(condition: unknown): boolean {
  if (typeof condition !== "object" || condition === null) return true;

  const operators = Object.keys(condition);
  return operators.every(op => VALID_PRISMA_OPERATORS.includes(op));
}

function controlWhereConditionForEachField(where: WhereClause): boolean {
  const fields = Object.keys(where);
  return fields.every(field => controlWhereCondition(where[field]));
}

function controlWhere(where: WhereClause | null | undefined): boolean {
  if (!where)
    return true;
  if (!controlWhereField(where))
    return false;
  if(!controlWhereConditionForEachField(where))
    return false;
  return true;
}

export function controlFields(select: SelectClause | undefined, where: WhereClause | undefined): boolean {
  return controlSelectField(select) && controlWhere(where);
}

export function errorInput()
{
  return NextResponse.json(
    { error: "Invalid fields requested" }, 
    { status: 400 }
  );
}

