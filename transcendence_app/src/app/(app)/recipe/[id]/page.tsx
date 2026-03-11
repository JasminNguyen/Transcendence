import { getIngredientImage } from "../../../../lib/recipes/server_side/getterIngredientsImage";
import { RecipeHeader, RecipeIngredients, RecipeSteps } from "./components";
import { loadRecipePage } from "./loader";

interface RecipeDetailProps {
  params: { id: string };
}

export default async function RecipePage({ params }: RecipeDetailProps) {
  const { id } = await params;
  const recipeId = parseInt(id, 10);
  if (isNaN(recipeId))
    return <div>Invalid recipe ID</div>;

  const data = await loadRecipePage(recipeId);
  if (!data)
    return <div>Recipe not found</div>;

  const { recipe, ingredients } = data;

  return (
    <div className="space-y-6">
      <RecipeHeader recipe={recipe} />
      <RecipeIngredients ingredients={ingredients} getIngredientImage={getIngredientImage} />
      <RecipeSteps recipe={recipe} />
    </div>
  );
}
