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

  return (
    <div className="space-y-6">
      <h5 className="text-center font-extrabold text-5xl text-pink-300">
        Our bests recipes
      </h5>

      <div className="flex justify-center items-center gap-6 mb-4">
        <ArrowButton
          direction="left"
          size={32}
          color="bg-pink-200"
          onClick={() =>
            changeRecipe((recipeId - 1 + recipes.length) % recipes.length)
          }
        />

        <ArrowButton
          direction="right"
          size={32}
          color="bg-pink-200"
          onClick={() => changeRecipe((recipeId + 1) % recipes.length)}
        />
      </div>

      <div
        className={`relative h-[300px] transition-opacity duration-200 ${
          isFading ? "opacity-0" : "opacity-100"
        }`}
      >
        <RecipeFront recipe={recipe} />
      </div>
    </div>
  );
}
