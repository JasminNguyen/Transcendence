import { getRecipesWithCondition } from "../../../../lib/recipes/server_side/gettersRecipe";
import Image from "next/image";
import { getIngredients } from "../../../../lib/recipes/server_side/getterIngredients";
import { getIngredientImage } from "../../../../lib/recipes/server_side/getterIngredientsImage";
import { Card } from "@/components/reusable-components/Card";
import { Grid } from "@/components/reusable-components/Grid";

interface RecipeDetailProps {
  params: { id: string };
}

interface Recipe {
  id: number;
  name: string;
  descShort: string | null;
  desc: string | null;
  imageCount: number | null;
  author: string | null;
}

interface Ingredient {
  id: number;
  quantity: number | null;
  unit: string | null;
  note: string | null;
  position: number | null;
  ingredient: {
    name: string;
  };
}

export function RecipeHeader({ recipe }: { recipe: Recipe }) {
  return (
    <div className="bg-blue-100 rounded-xl shadow-md overflow-hidden p-6 text-center">
      <div className="relative w-full aspect-[4/3] mb-4">
        <Image
          src={`/recipes/${recipe.id}/0.webp`}
          alt={recipe.name}
          fill
          className="object-contain rounded-lg"
        />
      </div>
      <h1 className="text-3xl font-bold mb-2">{recipe.name}</h1>
      <p className="text-gray-600 mb-2">{recipe.descShort}</p>
      <p className="text-sm text-gray-500">Contributor: {recipe.author}</p>
    </div>
  );
}
export function RecipeIngredients({ ingredients, getIngredientImage }: { ingredients: Ingredient[], getIngredientImage: (name: string) => string }) {
  return (
    <div className="mt-6 bg-blue-100 p-4 rounded-xl">
      <h2 className="text-2xl font-semibold mb-4">Ingredients</h2>
      <Grid gap={4} sm={1} md={2} lg={2} className="">
        {ingredients.map((i) => (
          <div
            key={i.id}
            className="flex items-center gap-4 p-4 bg-white rounded-lg hover:shadow duration-300 mx-1"
          >
            <Image
              src={getIngredientImage(i.ingredient.name)}
              alt={i.ingredient.name}
              width={80}
              height={80}
              className="object-cover rounded-full"
            />
            <span className="text-gray-700">
              {i.quantity?.toString() ?? ""} {i.unit} {i.ingredient.name}
            </span>
          </div>
        ))}
      </Grid>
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

export default async function RecipePage({ params }: RecipeDetailProps) {
  const { id } = await params;
  const recipeId = parseInt(id, 10);
  if (isNaN(recipeId))
    return <div>Invalid recipe ID</div>;

  const recipes = await getRecipesWithCondition({
    fields: ['id', 'name', 'descShort', 'desc', 'imageCount', 'author'],
    where: { id: { equals: recipeId } },
  });
  const recipe = recipes[0];
  const rawIngredients = await getIngredients(recipeId);
  const ingredients: Ingredient[] = rawIngredients.map((ing) => ({
    ...ing,
    quantity: ing.quantity !== null ? Number(ing.quantity) : null,
  }));

  if (!recipe)
    return <div>Recipe not found</div>;

  return (
    <div className="space-y-6">
      <RecipeHeader recipe={recipe} />
      <RecipeIngredients ingredients={ingredients} getIngredientImage={getIngredientImage} />
      <RecipeSteps recipe={recipe} />
    </div>
  );
}
