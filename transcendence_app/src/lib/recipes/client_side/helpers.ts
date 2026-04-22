import type { Recipe } from "@prisma/client";
import type { WhereCondition, Pagination, OrderBy } from "./useRecipes";

function appendRelationFilter(params: URLSearchParams, key: string, value: WhereCondition) {
  if (typeof value === "object" && value !== null && "some" in value) {
    Object.entries(value.some).forEach(([, val]) => {
      params.append(`where_${key}_equals`, String(val));
    });
  } else if (typeof value === "object" && value !== null) {
    Object.entries(value).forEach(([op, val]) => {
      params.append(`where_${key}_${op}`, String(val));
    });
  } else {
    params.append(`where_${key}`, String(value));
  }
}

export function buildRecipeQuery<K extends keyof Recipe>(options?: {
  fields?: K[];
  where?: Record<string, WhereCondition>;
  pagination?: Pagination;
  orderBy?: OrderBy;
  likedOnly?: boolean;
  myPreferenceOnly?: boolean;
  friendId?: string;
}) {
  const params = new URLSearchParams();

  if (options?.pagination) {
    params.set("page", String(options.pagination.page));
    params.set("pageSize", String(options.pagination.pageSize));
  }
  if (options?.fields) {
    params.append("fields", options.fields.join(","));
  }

  if (options?.where) {
    Object.entries(options.where).forEach(([key, value]) => {
      appendRelationFilter(params, key, value);
    });
  }

  if (options?.orderBy) {
    params.set("orderByField", String(options.orderBy.field));
    params.set("orderByDirection", options.orderBy.direction || "asc");
  }

  if (options?.likedOnly) {
    params.set("likedOnly", "true");
  }

  if (options?.myPreferenceOnly) {
    params.set("myPreferenceOnly", "true");
  }

  if (options?.friendId) {
    params.set("friendId", options.friendId);
  }

  return params.toString();
}

export async function fetchRecipes<K extends keyof Recipe>(options?: {
  fields?: K[];
  where?: Record<string, WhereCondition>;
  pagination?: Pagination;
  orderBy?: OrderBy;
  likedOnly?: boolean;
  myPreferenceOnly?: boolean;
  friendId?: string;
}) {
  const query = buildRecipeQuery(options);
  const res = await fetch(`/api/recipes?${query}`);
  if (!res.ok) {
    throw new Error("Failed to fetch recipes");
  }
  const data: { recipes: Partial<Recipe>[]; total: number } = await res.json();
  return data;
}
