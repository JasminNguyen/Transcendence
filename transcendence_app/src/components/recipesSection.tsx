"use client";

import { useState, useEffect } from "react";
import { RecipeFront } from "./recipeFront";
import { ArrowButton } from "./arrow"

export function RecipesSection({ recipes }: Props) {
  const [recipeId, setRecipeId] = useState(0);
  const [isFading, setIsFading] = useState(false);

  const changeRecipe = (newId: number) => {
    setIsFading(true);

    setTimeout(() => {
      setRecipeId(newId);
      setIsFading(false);
    }, 200);
  };

  const recipe = recipes[recipeId];

  if (!recipe) return <p>No recipes found</p>;

  return ( <div className="flex flex-col items-center space-y-8 bg-blue-20 py-10 px-4 sm:px-6 md:px-10 rounded-2xl shadow-lg">
  {/* Title */}
  <h5 className="text-center font-extrabold text-4xl sm:text-5xl md:text-6xl text-pink-300">
    Our Best Recipes
  </h5>

  {/* Navigation Arrows */}
  <div className="flex justify-center items-center gap-6">
    <ArrowButton
      direction="left"
      size={32}
      color="bg-pink-200 hover:bg-pink-300"
      onClick={() =>
        changeRecipe((recipeId - 1 + recipes.length) % recipes.length)
      }
    />
    <ArrowButton
      direction="right"
      size={32}
      color="bg-pink-200 hover:bg-pink-300"
      onClick={() => changeRecipe((recipeId + 1) % recipes.length)}
    />
  </div>

  {/* Recipe Card */}
  <div
    className={`relative w-full max-w-xl sm:max-w-2xl transition-opacity duration-300 ${
      isFading ? "opacity-0" : "opacity-100"
    }`}
  >
    <RecipeFront recipe={recipe} key={recipe.id}/>
  </div>
</div>
	 );
}
