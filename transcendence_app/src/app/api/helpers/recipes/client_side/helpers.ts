import type { Recipe } from "@prisma/client";
import type { WhereCondition } from "./hookRecipes";

/* Goal: compile the data we are searching for in an url format
   params.append("fields", "id,name");
   params.append("where_id", "1");
   result : // "fields=id,name&where_id=1"

useRecipes({
  fields: ["id", "name", "servings"],
  where: {
    id: { gt: 5 },
    servings: { lte: 4 },
    author: "John"
  }
});
return : fields=id,name,servings&where_id_gt=5&where_servings_lte=4&where_author=John
*/
export function buildRecipeQuery<K extends keyof Recipe>(
	options?: { fields?: K[]; where?: Record<string, WhereCondition>; }) 
{
  const params = new URLSearchParams();

  if (options?.fields) {
    params.append("fields", options.fields.join(","));
  }
  
  if (options?.where){
    Object.entries(options.where).forEach(([key, value]) => {
      if (typeof value === "object" && value !== null) {
        Object.entries(value).forEach(([op, val]) => {
          params.append(`where_${key}_${op}`, String(val));
        });
      } else {
        params.append(`where_${key}`, String(value));
      }
    });
  }
  return params.toString();
}

/* Goal: use the api/recipes to search into the database
 * the query previously built is sent through the "url"
 * we use .json() to transform the server answer into our.
*/
export async function fetchRecipes<K extends keyof Recipe>(
	options?: { fields?: K[]; where?: Record<string, WhereCondition>; })
  {
	  const query = buildRecipeQuery(options);
	  const res = await fetch(`/api/recipes?${query}`);
	  if (!res.ok)
	  {
	  	throw new Error("Failed to fetch recipes");
	  }
	  const data: Partial<Recipe>[] = await res.json();
  return data;
}

