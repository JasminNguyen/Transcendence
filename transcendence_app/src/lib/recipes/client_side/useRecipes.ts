"use client";
import { useState, useEffect } from "react";
import type { Recipe } from "@prisma/client";
import { fetchRecipes } from "./helpers";

export type WhereCondition =
  | number
  | string
  | {
      gt?: number;
      gte?: number;
      lt?: number;
      lte?: number;
      equals?: string | number;
      contains?: string;
      mode?: string;
    }
  | { some: Record<string, string | number> };

export type Pagination = {
  page: number;
  pageSize: number;
};

export type OrderBy<T extends string = string> = {
  field: T;
  direction?: "asc" | "desc";
};

/*
 * goal : return data and status
 *exp : useRecipes ({ fields: [ "id","name" ], where: { id: 1} })
 * return : Partial<Recipes[]> -> filtered data
 * loading : return -> true if in progress
 * error : return -> null if nothing wrong <Error> object otherwise
 */
export function useRecipes<K extends keyof Recipe>(options?: {
  fields?: K[];
  where?: Record<string, WhereCondition>;
  pagination?: Pagination;
  orderBy?: OrderBy<keyof Recipe>;
}): { recipes: Partial<Recipe>[]; total: number; loading: boolean; error: Error | null } {
  const [recipes, setRecipes] = useState<Partial<Recipe>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [total, setTotal] = useState(0);
  const optionsKey = JSON.stringify(options ?? {});

  useEffect(() => {
    setLoading(true);
    setError(null);

    fetchRecipes(options)
      .then(({ recipes, total }) => {
        setRecipes(recipes);
        setTotal(total);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [optionsKey]);

  return { recipes, total, loading, error };
}
