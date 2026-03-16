"use client";

import { useMemo } from "react";
import type { WhereCondition } from "@/lib/recipes/client_side/useRecipes";
import type { PagedState } from "./usePagedSection";
import RecipesSectionBlock from "./RecipesSectionBlock";

type MyRecipesSectionProps = {
  authorUsername: string;
  pageState: PagedState;
};

export default function MyRecipesSection({
  authorUsername,
  pageState,
}: MyRecipesSectionProps) {
  const authoredWhere = useMemo<Record<string, WhereCondition>>(
    () => ({
      author: {
        equals: authorUsername,
        mode: "insensitive",
      },
    }),
    [authorUsername],
  );

  return (
    <RecipesSectionBlock
      title="My Recipes"
      subtitle={`Recipes authored by ${authorUsername}`}
      emptyStateMessage="You have not authored any recipes yet."
      buttonHref="/recipe/add"
      buttonLabel="Add a Recipe"
      buttonClassName="bg-pink-200 text-pink-900 hover:bg-pink-300 focus-visible:ring-pink-300"
      pageState={pageState}
      where={authoredWhere}
    />
  );
}
