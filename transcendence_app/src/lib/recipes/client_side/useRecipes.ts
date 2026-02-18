"use client";
import { useState, useEffect } from "react";
import type { Recipe } from "@prisma/client";
import { fetchRecipes } from "./helpers";

export type WhereCondition = 
  | number 
  | string 
  | { gt?: number; gte?: number; lt?: number; lte?: number; equals?: string | number };

/*Goal: get information from client side component 
 *argument: not mandatory 
 *exp : useRecipes ({ fields: [ "id","name" ], where: { id: 1} })  
 * 
 * return : Partial<Recipes[]> -> filtred data
 * loading : return -> true if in progress
 * error : return -> null if nothing wrong <Error> object otherwise
 * optionsKey help us to trigger the fetch only if the options are changing.
 * this avoid continuous loading. It should be done for the registration page as well.
 *
*/
export function useRecipes<K extends keyof Recipe>(options?: {
  fields?: K[];
  where?: Record<string, WhereCondition>;
}): { recipes: Partial<Recipe>[]; loading: boolean; error: Error | null }
{
  const [recipes, setRecipes] = useState<Partial<Recipe>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const optionsKey = JSON.stringify(options ?? {});

  useEffect(() => {
    setLoading(true);
    setError(null);

    fetchRecipes(options)
    .then(setRecipes)
    .catch(setError)
    .finally(() => setLoading(false));
  }, [optionsKey]);


  return { recipes, loading, error };
}

