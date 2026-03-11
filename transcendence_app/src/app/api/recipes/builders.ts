import { buildCondition } from "./builderHelper"
import { VALID_RECIPE_FIELDS } from "./control";
import { WhereClause, SomeCondition, PrismaFieldCondition } from "./types";

/* goal : build list of fields
 * receive a string with all the fields
 * like that : id,name,servings
 * return fields to be returned 
 */
export function buildSelect(fieldsParam: string | null) {
  if (!fieldsParam)
    return undefined;

  const fields = fieldsParam
    .split(",")
    .map((f) => f.trim())
    .filter((f) => f.length > 0);

  if (fields.length === 0) {
    return undefined;
  }

  return Object.fromEntries(fields.map((f) => [f, true]));
}

function handleJoinWhere(where: WhereClause, field: string, operator: string, val: string | number) {
  switch (field) {
    case "dietaries":
      if (!where.dietaries) where.dietaries = { some: {} };
      if (operator === "equals") (where.dietaries as SomeCondition).some.name = val;
      break;
  }
}

/* goal : build lists of where 
 * receive the complete querry 
 * !if isNan(num) is used to atribute a number if we can, otherwise a string
 * return an object indicating sql condition
 */
export function buildWhere(searchParams: URLSearchParams) {
  const where: WhereClause = {};

  searchParams.forEach((value, key) => {
    if (key.startsWith("where_")) {
      const [, field, operator] = key.split("_");
      const num = Number(value);
      const val = isNaN(num) ? value : num;
      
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


export function buildPagination(searchParams: URLSearchParams) {
  let page = Number(searchParams.get("page")) || 1;
  let pageSize = Number(searchParams.get("pageSize")) || 10;

  page = Math.max(1, page);
  pageSize = Math.min(Math.max(1, pageSize), 100);
  
  const skip = (page - 1) * pageSize;
  const take = pageSize;

  return { skip, take };
}

export function buildOrderBy(searchParams: URLSearchParams) {
  const field = searchParams.get("orderByField") ?? "id";
  const direction = (searchParams.get("orderByDirection") ?? "asc").toLowerCase();

  const orderField = VALID_RECIPE_FIELDS.includes(field) ? field : "id";

  const orderDirection = direction === "desc" ? "desc" : "asc";

  return { [orderField]: orderDirection };
}
