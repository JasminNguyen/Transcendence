import { useState, useEffect } from "react";
import type { Recipe } from "@prisma/client";
import { fetchRecipes } from "./helpers";

type WhereCondition = 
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
*/
export function useRecipes<K extends keyof Recipe>(options?: {
  fields?: K[];
  where?: Record<string, WhereCondition>;
}):promise<Partial<Recipe>[]>  
{
  const [recipes, setRecipes] = useState<Partial<Recipe>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchRecipes(options)
      .then(setRecipes)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [options]);

  return { recipes, loading, error };
}

