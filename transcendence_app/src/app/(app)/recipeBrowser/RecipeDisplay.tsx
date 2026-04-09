"use client";

/**
 * Client component that loads recipe data and renders it as a card grid.
 * Handles loading and error UI states before rendering results.
 */
import { useRecipes } from "../../../lib/recipes/client_side/useRecipes";
import { Grid } from "../../../components/reusable-components/Grid";
import { Card } from "../../../components/reusable-components/Card";
import { useEffect } from "react";
import type { Recipe } from "@prisma/client";
import type { WhereCondition } from "@/lib/recipes/client_side/useRecipes";

type Pagination = {
  page: number;
  pageSize: number;
};

export type OrderBy<T extends string = string> = {
  field: T;
  direction: "asc" | "desc";
};

interface RecipeDisplayProps<K extends keyof Recipe> {
  fields?: K[];
  where?: Record<string, WhereCondition>;
  pagination?: Pagination;
  orderBy?: OrderBy<keyof Recipe>;
  onTotalChange?: (total: number) => void;
}

/**
 * Fetches recipes using selected fields, filters, pagination, and ordering.
 * Whenever the fetched total changes, it notifies the parent so page limits can be recomputed.
 * To avoid rendering broken links/cards, it only displays rows that include both `id` and `name`.
 * @param props Query and render options coming from the recipe browser state.
 * @return Loading/error text, a guard message when fields are empty, or a grid of recipe cards.
 */
export function RecipeDisplay<K extends keyof Recipe>({
  fields = [],
  where,
  pagination,
  orderBy,
  onTotalChange,
}: RecipeDisplayProps<K>) {
  const {
    recipes,
    total = 0,
    loading,
    error,
  } = useRecipes<K>({ fields, where, pagination, orderBy });

  useEffect(() => {
    if (onTotalChange) onTotalChange(total);
  }, [total, onTotalChange]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>error_in_the_page</div>;
  if (!fields.length) return <div>No fields specified</div>;

  const displayableRecipes = recipes.filter(
    (recipe): recipe is Partial<Recipe> & Pick<Recipe, "id" | "name"> =>
      recipe.id !== undefined && recipe.name !== undefined
  );

  return (
    <Grid sm={2} lg={3} gap="6">
      {displayableRecipes.map((recipe) => (
        <Card
          key={recipe.id}
          design={{
            color: "bg-blue-50",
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
