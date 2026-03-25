import Image from "next/image";
import { Card } from "@/components/reusable-components/Card";
import { Grid } from "@/components/reusable-components/Grid";
import { Recipe, Ingredient } from "./types";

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
      <p className="text-sm text-gray-500">
        Contributor: {recipe.authorId != null ? `User #${recipe.authorId}` : "Unknown"}
      </p>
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
              {i.quantity?.toString() ?? ""} {i.unitRef?.symbol ?? ""} {i.ingredient.name}
            </span>
          </div>
        ))}
      </Grid>
    </div>
  );
}

export function RecipeSteps({ steps }: { steps: Array<{ position: number; text: string }> }) {
  return (
    <Card design={{ color: "bg-white", title: "Steps" }} className="mt-6 shadow" disableHover>
      {steps.length === 0 ? (
        <p className="text-sm text-slate-500 text-left"> No steps.</p>
      ) : (
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-base text-slate-700 text-left">
          {steps.map((s) => (
            <li key={s.position}>{s.text.replace(/^\d+\.\s*/, "")}</li>
          ))}
        </ol>
      )}
    </Card>
  );
}
