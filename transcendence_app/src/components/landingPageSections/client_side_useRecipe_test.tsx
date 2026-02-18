"use client";

import { useRecipes } from "../../app/api/helpers/recipes/client_side/useRecipes" ;

/* goal test useRecipes
 * */
export  function RecipesClient() {

	const { recipes, loading, error } = useRecipes({fields:[ "id", "name", "descShort"], where:{ id: {equals : 1, lt :3 } }, });
	
	if (loading)
	  return <div>Loading...</div>;
	if (error)
	  return <div>Error: {error.message}</div>;

  return (
    <div className="space-y-4">
      {recipes.map(recipe => (
        <div key={recipe.id} className="p-4 border rounded">
          <h2 className="font-semibold">{recipe.name}</h2>
          <p>{recipe.descShort}</p>
        </div>
      ))}
    </div>
  );
}

