import { buildCondition } from "./builderHelper";
import { VALID_RECIPE_FIELDS } from "./control";

// Fields that are String-typed in the schema and must not be coerced to numbers
const STRING_FIELDS = ["authorId"];
import { WhereClause, SomeCondition, PrismaFieldCondition } from "./types";

/**
 * Builds a Prisma select object from a comma-separated fields string.
 * @param fieldsParam Comma-separated list of requested fields.
 * @returns Prisma select clause or undefined when no valid field is provided.
 */
export function buildSelect(fieldsParam: string | null) {
  if (!fieldsParam) return undefined;

  const fields = fieldsParam
    .split(",")
    .map((f) => f.trim())
    .filter((f) => f.length > 0);

  if (fields.length === 0) {
    return undefined;
  }

  return Object.fromEntries(fields.map((f) => [f, true]));
}

/**
 * Handles relation-based where filters.
 * @param where Mutable where object to enrich.
 * @param field Target relation field.
 * @param operator Prisma operator for the relation filter.
 * @param val Value to apply to the relation condition.
 */
function handleJoinWhere(
  where: WhereClause,
  field: string,
  operator: string,
  val: string | number
) {
  switch (field) {
    case "dietaries":
      if (!where.dietaries) where.dietaries = { some: {} };
      if (operator === "equals") (where.dietaries as SomeCondition).some.name = val;
      break;
  }
}

/**
 * Builds a Prisma where object from URL search parameters.
 * @param searchParams Request query parameters.
 * @returns Prisma where clause or undefined when no where filter is provided.
 */
export function buildWhere(searchParams: URLSearchParams) {
  const where: WhereClause = {};

  searchParams.forEach((value, key) => {
    if (key.startsWith("where_")) {
      const [, field, operator] = key.split("_");
      const num = Number(value);
      const val = STRING_FIELDS.includes(field) || isNaN(num) ? value : num;

      if (["dietaries"].includes(field)) {
        handleJoinWhere(where, field, operator, val);
        return;
      }

      const condition = buildCondition(field, val, operator);

      if (where[field]) {
        Object.assign(where[field] as PrismaFieldCondition, condition[field]);
      } else {
        Object.assign(where, condition);
      }
    }
  });

  return Object.keys(where).length > 0 ? where : undefined;
}

/**
 * Builds pagination values from URL search parameters.
 * @param searchParams Request query parameters.
 * @returns Prisma pagination object containing skip and take.
 */
export function buildPagination(searchParams: URLSearchParams) {
  let page = Number(searchParams.get("page")) || 1;
  let pageSize = Number(searchParams.get("pageSize")) || 10;

  page = Math.max(1, page);
  pageSize = Math.min(Math.max(1, pageSize), 100);

  const skip = (page - 1) * pageSize;
  const take = pageSize;

  return { skip, take };
}

/**
 * Builds a Prisma orderBy object from URL search parameters.
 * @param searchParams Request query parameters.
 * @returns Prisma orderBy clause with validated field and direction.
 */
export function buildOrderBy(searchParams: URLSearchParams) {
  const field = searchParams.get("orderByField") ?? "id";
  const direction = (searchParams.get("orderByDirection") ?? "asc").toLowerCase();

  const orderField = VALID_RECIPE_FIELDS.includes(field) ? field : "id";

  const orderDirection = direction === "desc" ? "desc" : "asc";

  return { [orderField]: orderDirection };
}
