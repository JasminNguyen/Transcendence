"use client";                                                                                                                                                                                                      
                                                                                                                                                                                                                   
import { useState } from "react";                                                                                                                                                                       
import { RecipeFront } from "./RecipeFront";                                                                                                                                                                       
import { ArrowButton } from "../reusable-components/Arrow"                                                                                                                                                         
import type { Recipe } from "@prisma/client";                                                                                                                                                                      
import Link from "next/link";
                                                                                                                                                                                                                   
type Props = {                                                                                                                                                                                                     
  recipes: Recipe[];                                                                                                                                                                                               
};                                                                                                                                                                                                                 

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

  return ( <div className="flex flex-col items-center space-y-8 bg-blue-200 py-10 px-4 sm:px-6 md:px-10 rounded-2xl shadow-lg">
  <h5 className="text-center font-extrabold text-4xl sm:text-5xl md:text-6xl text-pink-300">
    Our Best Recipes
  </h5>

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
  <div className="flex flex-col items-center space-y-4">
  <RecipeFront recipe={recipe} key={recipe.id} />
  <Link
    href="/recipeBrowser"
    className="px-6 py-3 rounded-lg font-medium
               transition-all duration-300
               hover:scale-105 hover:-translate-y-0.5
               active:scale-95 bg-pink-200 hover:bg-pink-300 text-white">
    All recipes
  </Link>
  </div>
<<<<<<< HEAD
</div>
         );
}
=======
</div>);
}
>>>>>>> origin/main
