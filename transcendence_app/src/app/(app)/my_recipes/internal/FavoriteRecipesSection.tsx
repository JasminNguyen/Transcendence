"use client";

import type { PagedState } from "./usePagedSection";
import RecipesSectionBlock from "./RecipesSectionBlock";

type FavoriteRecipesSectionProps = {
  pageState: PagedState;
};

/**
 * Configures and renders the favorite-recipes section block.
 *
 * @param pageState - Shared pagination state for this section.
 */
export default function FavoriteRecipesSection({ pageState }: FavoriteRecipesSectionProps) {
  return (
    <RecipesSectionBlock
      title="Favorite Recipes"
      subtitle="All recipes you currently like."
      emptyStateMessage="You do not have any liked recipes yet."
      buttonHref="/recipe-browser"
      buttonLabel="Browse More Recipes"
      pageState={pageState}
      likedOnly
    />
  );
}
