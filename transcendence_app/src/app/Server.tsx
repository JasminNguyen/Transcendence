"use client";
import { useEffect, useState } from "react";

type Recipe = {
  id: string;
  name: string;
  description: string;
};

export  function RecipesClient() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  useEffect(() => {
    async function fetchRecipes() {
      const res = await fetch("/api/recipes"); // call your API route
      const data = await res.json();
      setRecipes(data);
    }
    fetchRecipes();
  }, []);

  return (
    <div className="space-y-4">
      {recipes.map(recipe => (
        <div key={recipe.id} className="p-4 border rounded">
          <h2 className="font-semibold">{recipe.name}</h2>
          <p>{recipe.description}</p>
        </div>
      ))}
    </div>
  );
}

