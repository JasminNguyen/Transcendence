"use client"
import Image from "next/image";
import { useRecipes } from "../../../lib/recipes/client_side/useRecipes"
import Link from "next/link";
import { Grid } from "../../../components/reusable-components/Grid";
import { Card } from "../../../components/reusable-components/Card";

type Pagination = {
  page: number;
  pageSize: number;
};

type OrderBy<T extends string = string> = {
  field: T;
  direction?: "asc" | "desc";
};

interface RecipeDisplayProps<T extends Record<string, any>> {
  fields?: (keyof T)[];
  where?: Record<string, any>;
  pagination?: Pagination;
  orderBy?: OrderBy
}

export function RecipeDisplay<T extends Record<string, any>>({ fields = [], where, pagination, orderBy }: RecipeDisplayProps<T>) {
  const { recipes = [], loading, error } = useRecipes<T>({ fields, where, pagination, orderBy });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!fields.length) return <div>No fields specified</div>;
  
  const visibleFields = fields.filter((f) => f !== "id");

  return (
  <Grid sm={2} lg={3} gap="6">
    {recipes.map((recipe) => (
      <Card
        key={recipe.id}
        design={{
          color: "bg-blue-50 ",
          title: recipe.name,
          text: recipe.descShort || "",
        }}
        imageSrc={`/recipes/${recipe.id}/0.webp`}
        imageSize={190}
        href={`/recipe/${recipe.id}`}
        className="w-55"
      />
    ))}
  </Grid>
  );
}
