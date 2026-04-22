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
  likedOnly?: boolean;
  myPreferenceOnly?: boolean;
  friendId?: string;
  likedIds?: Set<number>;
  onToggleLike?: (id: number) => void;
}

/**
 * Fetches recipes using selected fields, filters, pagination, and ordering.
 * When `friendId` is present, the API verifies the friendship before filtering by author.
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
  likedOnly,
  myPreferenceOnly,
  friendId,
  likedIds,
  onToggleLike,
}: RecipeDisplayProps<K>) {
  const {
    recipes,
    total = 0,
    loading,
    error,
  } = useRecipes<K>({ fields, where, pagination, orderBy, likedOnly, myPreferenceOnly, friendId });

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
      {displayableRecipes.map((recipe) => {
        const isLiked = likedIds?.has(recipe.id) ?? false;
        return (
          <Card
            key={recipe.id}
            design={{
              color: "bg-blue-50",
              title: recipe.name,
              text: recipe.descShort || "",
            }}
            imageSrc={
              (recipe.imageCount ?? 0) > 0
                ? `/recipes/${recipe.id}/0.webp`
                : "/recipes/default.webp"
            }
            imageFallbackSrc="/recipes/default.webp"
            href={`/recipe/${recipe.id}`}
            className="w-55 mx-auto"
            actions={
              onToggleLike ? (
                <button
                  type="button"
                  onClick={() => onToggleLike(recipe.id)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-2xl leading-none shadow-sm transition-transform duration-150 group-hover:scale-105 hover:scale-125"
                  aria-label={isLiked ? "Unlike" : "Like"}
                >
                  {isLiked ? "❤️" : "🤍"}
                </button>
              ) : undefined
            }
          />
        );
      })}
    </Grid>
  );
}
