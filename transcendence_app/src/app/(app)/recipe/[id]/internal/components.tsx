import Image from "next/image";
import { Grid } from "@/components/reusable-components/Grid";
import { Recipe, Ingredient, RecipeStep } from "./types";
import LikeRecipeButton from "./LikeRecipeButton";
import RecipeHeaderImage from "./RecipeHeaderImage";
import RecipeImageUpload from "./RecipeImageUpload";

export function RecipeHeader({
  recipe,
  initialLiked,
  hasImage,
  isAuthor,
}: {
  recipe: Recipe;
  initialLiked: boolean;
  hasImage: boolean;
  isAuthor: boolean;
}) {
  return (
    <div className="bg-blue-100 rounded-xl shadow-md overflow-hidden p-6 text-center">
      <RecipeHeaderImage
        recipeId={recipe.id}
        recipeName={recipe.name}
        imageCount={recipe.imageCount}
        hasImage={hasImage}
      />
      <h1 className="text-3xl font-bold mb-2">{recipe.name}</h1>
      {isAuthor && (
        <div className="mb-2 flex justify-center">
          <RecipeImageUpload recipeId={recipe.id} imageCount={recipe.imageCount} />
        </div>
      )}
      <p className="text-gray-600 mb-2">{recipe.descShort}</p>
      <p className="text-sm text-gray-500">Contributor: {recipe.authorUsername}</p>
      <div className="mt-4 flex justify-center">
        <LikeRecipeButton recipeId={recipe.id} initialLiked={initialLiked} />
      </div>
    </div>
  );
}

export function RecipeIngredients({
  ingredients,
  getIngredientImage,
}: {
  ingredients: Ingredient[];
  getIngredientImage: (name: string) => string;
}) {
  return (
    <div className="mt-6 bg-blue-100 p-4 rounded-xl">
      <h2 className="text-2xl font-semibold mb-4">Ingredients</h2>
      <div className="max-h-56 md:max-h-[370px] overflow-y-auto pr-1">
        <Grid gap={4} sm={1} md={2} lg={2} className="">
          {ingredients.map((i) => (
            <div
              key={i.id}
              className="flex items-center gap-2 p-2 md:gap-4 md:p-4 bg-white rounded-lg hover:shadow duration-300 mx-1"
            >
              <Image
                src={getIngredientImage(i.ingredient.name)}
                alt={i.ingredient.name}
                width={80}
                height={80}
                className="object-cover rounded-full w-12 h-12 md:w-20 md:h-20"
              />
              <span className="text-gray-700 text-sm md:text-base">
                {i.quantity?.toString() ?? ""} {i.unitRef?.symbol ?? ""}{" "}
                {i.ingredient.name.replace(/_/g, " ")}
              </span>
            </div>
          ))}
        </Grid>
      </div>
    </div>
  );
}

export function RecipeSteps({ steps }: { steps: RecipeStep[] }) {
  return (
    <div className="mt-6 bg-white rounded-xl shadow p-6">
      <h2 className="text-2xl font-semibold mb-4">Steps</h2>
      <ol className="space-y-3 list-decimal list-inside">
        {steps.map((step) => (
          <li key={step.position} className="text-gray-700">
            {step.text}
          </li>
        ))}
      </ol>
    </div>
  );
}
