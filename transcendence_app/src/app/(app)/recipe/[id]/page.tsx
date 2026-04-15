import { getIngredientImage } from "../../../../lib/recipes/server_side/getterIngredientsImage";
import { RecipeHeader, RecipeIngredients, RecipeSteps } from "./internal/components";
import { loadRecipePage } from "./internal/loader";
import checkUserLoggedIn from "../../../../lib/authCookie";
import { BackButton } from "@/components/reusable-components/BackButton";
import { prisma } from "@/lib/prisma";

interface RecipeDetailProps {
  params: { id: string };
}

export default async function RecipePage({ params }: RecipeDetailProps) {
  const user = await checkUserLoggedIn();

  const { id } = await params;
  const recipeId = parseInt(id, 10);
  if (isNaN(recipeId)) return <div>error_in_the_page</div>;

  const data = await loadRecipePage(recipeId);
  if (!data) return <div>Recipe not found</div>;

  const { recipe, ingredients, steps, hasImage } = data;
  const likedByUser = await prisma.recipe.findFirst({
    where: {
      id: recipeId,
      likedBy: { some: { id: user.id } },
    },
    select: { id: true },
  });

  const isAuthor = user.id === recipe.authorId;

  return (
    <div className="space-y-6">
      <div className="w-full">
        <BackButton href="/recipe-browser" />
      </div>
      <RecipeHeader
        recipe={recipe}
        initialLiked={Boolean(likedByUser)}
        hasImage={hasImage}
        isAuthor={isAuthor}
      />
      <RecipeIngredients ingredients={ingredients} getIngredientImage={getIngredientImage} />
      <RecipeSteps steps={steps} />
      <div className="w-full">
        <BackButton href="/recipe-browser" />
      </div>
    </div>
  );
}
