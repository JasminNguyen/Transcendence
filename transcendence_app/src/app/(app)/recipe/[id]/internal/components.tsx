import Image from "next/image";
import { Card } from "@/components/reusable-components/Card";
import { Grid } from "@/components/reusable-components/Grid";
import { Recipe, Ingredient } from "./types";
import LikeRecipeButton from "./LikeRecipeButton";
import RecipeHeaderImage from "./RecipeHeaderImage";

export function RecipeHeader({
  recipe,
  initialLiked,
  hasImage,
}: {
  recipe: Recipe;
  initialLiked: boolean;
  hasImage: boolean;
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
      <p className="text-gray-600 mb-2">{recipe.descShort}</p>
      <p className="text-sm text-gray-500">Contributor: {recipe.author}</p>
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
                {i.quantity?.toString() ?? ""} {i.unit} {i.ingredient.name.replace(/_/g, " ")}
              </span>
            </div>
          ))}
        </Grid>
      </div>
    </div>
  );
}

export function RecipeSteps({ recipe }: { recipe: Recipe }) {
  return (
    <Card
      design={{ color: "bg-white", title: "Steps", text: recipe.desc ?? undefined }}
      className="mt-6 shadow"
      disableHover={true}
    />
  );
}
