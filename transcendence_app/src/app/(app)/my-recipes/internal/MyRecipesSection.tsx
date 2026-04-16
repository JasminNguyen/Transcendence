"use client";

import { useMemo } from "react";
import type { WhereCondition } from "@/lib/recipes/client_side/useRecipes";
import type { PagedState } from "./usePagedSection";
import RecipesSectionBlock from "./RecipesSectionBlock";

type MyRecipesSectionProps = {
  authorId: string;
  authorUsername: string;
  pageState: PagedState;
};

/**
 * Configures and renders recipes authored by the logged-in user.
 *
 * @param authorId - Author identifier used for recipe filtering.
 * @param authorUsername - Username shown in the section subtitle.
 * @param pageState - Shared pagination state for this section.
 */
export default function MyRecipesSection({
  authorId,
  authorUsername,
  pageState,
}: MyRecipesSectionProps) {
  const authoredWhere = useMemo<Record<string, WhereCondition>>(
    () => ({
      authorId: {
        equals: authorId,
      },
    }),
    [authorId]
  );

  return (
    <RecipesSectionBlock
      title="My Recipes"
      subtitle={`Recipes authored by ${authorUsername}`}
      emptyStateMessage="You have not authored any recipes yet."
      buttonHref="/recipe-input"
      buttonLabel="Add a Recipe"
      buttonClassName="bg-pink-200 text-pink-900 hover:bg-pink-300 focus-visible:ring-pink-300"
      pageState={pageState}
      where={authoredWhere}
    />
  );
}
