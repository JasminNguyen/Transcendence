"use client"
import Image from "next/image";
import { useRecipes } from "../../../lib/recipes/client_side/useRecipes"
import Link from "next/link";

interface RecipeDisplayProps<T extends Record<string, any>> {
  fields?: (keyof T)[];
  where?: Record<string, any>;
}

export function RecipeDisplay<T extends Record<string, any>>({ fields = [], where }: RecipeDisplayProps<T>) {
  const { recipes = [], loading, error } = useRecipes<T>({ fields, where });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!fields.length) return <div>No fields specified</div>;

  const visibleFields = fields.filter((f) => f !== "id");
  return (
<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 justify-items-center px-4">
      {recipes.map((recipe) => (
        <div key={recipe.id} className="w-55  p-4 border rounded overflow-hidden transform transition duration-300 hover:scale-105">
        <Link href={`/recipe/${recipe.id}`}>
          <div className="relative w-full h-48">
            <Image
              src={`/recipes/${recipe.id}/0.webp`}
              alt="Recipe image"
              width={190}
              height={190}
              className="object-cover"
            />
          </div>
  
          {visibleFields.map((field) => (
          <p
            key={String(field)}
            className="truncate text-sm"
            title={String(recipe[field])}>
            {field === "name" ? <strong>{String(recipe[field])}</strong> : String(recipe[field])}
          </p>
          ))}
</Link>
        </div>
      ))}
    </div>
  );
}
