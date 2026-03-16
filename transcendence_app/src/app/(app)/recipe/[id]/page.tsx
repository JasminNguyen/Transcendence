import { getIngredientImage } from "../../../../lib/recipes/server_side/getterIngredientsImage";
import { RecipeHeader, RecipeIngredients, RecipeSteps } from "./components";
import { loadRecipePage } from "./loader";
import checkUserLoggedIn from "../../../../lib/authCookie";
import { BackButton } from "../../../../components/reusable-components/BackButton";

interface RecipeDetailProps {
  params: { id: string };
}

export default async function RecipePage({ params }: RecipeDetailProps) {
  await checkUserLoggedIn();

  const { id } = await params;
  const recipeId = parseInt(id, 10);
  if (isNaN(recipeId)) return <div>error_in_the_page</div>;

  const data = await loadRecipePage(recipeId);
  if (!data) return <div>Recipe not found</div>;

  const { recipe, ingredients } = data;

  return (
    <div className="space-y-6">
      <RecipeHeader recipe={recipe} />
      <RecipeIngredients ingredients={ingredients} getIngredientImage={getIngredientImage} />
      <RecipeSteps recipe={recipe} />
      <BackButton href="/recipeBrowser" />
    </div>
  );
}
