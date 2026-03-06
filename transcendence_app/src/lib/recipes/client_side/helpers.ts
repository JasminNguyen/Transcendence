import type { Recipe } from "@prisma/client";
import type { WhereCondition, Pagination } from "./useRecipes";

function appendRelationFilter(params: URLSearchParams, key: string, value: any) {
  if (typeof value === "object" && value !== null && "some" in value) {
    Object.entries(value.some).forEach(([op, val]) => {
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

export function buildRecipeQuery<K extends keyof Recipe>(
  options?: { fields?: K[]; where?: Record<string, WhereCondition>; pagination?: Pagination;}
) {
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

  return params.toString();
}

export async function fetchRecipes<K extends keyof Recipe>(
  options?: { fields?: K[]; where?: Record<string, WhereCondition>; pagination?: Pagination;}
) {
  const query = buildRecipeQuery(options);
  const res = await fetch(`/api/recipes?${query}`);
  if (!res.ok) {
    throw new Error("Failed to fetch recipes");
  }
  const data: Partial<Recipe>[] = await res.json();
  return data;
}

