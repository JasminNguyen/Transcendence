import { getRecipesWithCondition } from "../../../../lib/recipes/server_side/gettersRecipe";
import Image from "next/image";
import { getIngredients } from "../../../../lib/recipes/server_side/getterIngredients";
import { getIngredientImage } from "../../../../lib/recipes/server_side/getterIngredientsImage";

interface RecipeDetailProps {
  params: { id: string };
}

export default async function RecipeDetail({ params }: RecipeDetailProps) {
  const { id } = await params;
  const recipeId = parseInt(id, 10);
  if (isNaN(recipeId))
    return <div>Invalid recipe ID</div>;

  const recipes = await getRecipesWithCondition({
    fields: ['id', 'name', 'descShort', 'desc', 'imageCount', 'author'],
    where: { id: { equals: recipeId } },
  });
  const recipe = recipes[0];
  const ingredients = await getIngredients(recipeId);

  if (!recipe)
    return <div>Recipe not found</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">{recipe.name}</h1>
      <p>{recipe.descShort}</p> 
      <p>contributor : {recipe.author}</p>
      <div className="my-4">
        <Image
          src={`/recipes/${recipe.id}/0.webp`}
          alt={recipe.name}
          width={400}
          height={400}
          className="object-cover"
        />
      </div>
      <ul>
			  {ingredients.map((i) => (
					<li key={i.id} className="flex items-center gap-4">
		      <Image
		        src={getIngredientImage(i.ingredient.name)}
		        alt={i.ingredient.name}
		        width={100}
		        height={100}
		        className="object-cover rounded-full"
		      />
					  <span>
					    {i.quantity?.toString() ?? ""} {i.unit} {i.ingredient.name}
					  </span>
					</li>
			))}
      </ul>
      <div>{recipe.desc}</div>
    </div>
  );
}
