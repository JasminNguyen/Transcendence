"use client";

import type { PagedState } from "./usePagedSection";
import RecipesSectionBlock from "./RecipesSectionBlock";

type FavoriteRecipesSectionProps = {
  pageState: PagedState;
};

export default function FavoriteRecipesSection({
  pageState,
}: FavoriteRecipesSectionProps) {
  return (
    <RecipesSectionBlock
      title="Favorite Recipes"
      subtitle="All recipes you currently like."
      emptyStateMessage="You do not have any liked recipes yet."
      buttonHref="/recipeBrowser"
      buttonLabel="Browse More Recipes"
      pageState={pageState}
      likedOnly
    />
  );
}
