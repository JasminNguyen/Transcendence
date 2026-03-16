"use client";

import { RecipeDisplay } from "./RecipeDisplay";
import { RecipeSelector } from "./RecipeSelector";
import { useRecipeBrowser } from "./useRecipeBrowser";
import { useLikedRecipes } from "@/lib/recipes/client_side/useLikedRecipes";

export default function RecipeBrowserView() {
  const {
    searchTerm,
    setSearchTerm,
    dietaryFilter,
    setDietaryFilter,
    showLikedOnly,
    setShowLikedOnly,
    myPreferenceOnly,
    setMyPreferenceOnly,
    page,
    setPage,
    pageSize,
    setPageSize,
    order,
    setOrder,
    setTotalRecipes,
    maxPage,
    where,
  } = useRecipeBrowser();

  const { likedIds, toggleLike } = useLikedRecipes();

  const handleDietaryChange = (value: string | null) => {
    setDietaryFilter(value);
    if (value) {
      setMyPreferenceOnly(false);
    }
  };

  const handleMyPreferenceOnlyChange = (value: boolean) => {
    setMyPreferenceOnly(value);
    if (value) {
      setDietaryFilter(null);
    }
  };

  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <RecipeSelector
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        dietaryFilter={dietaryFilter}
        onDietaryChange={handleDietaryChange}
        showLikedOnly={showLikedOnly}
        onShowLikedOnlyChange={setShowLikedOnly}
        myPreferenceOnly={myPreferenceOnly}
        onMyPreferenceOnlyChange={handleMyPreferenceOnlyChange}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        maxPage={maxPage}
        order={order}
        onOrderChange={setOrder}
      />
      <RecipeDisplay
        fields={["id", "name", "descShort"]}
        where={where}
        pagination={{ page, pageSize }}
        orderBy={order}
        onTotalChange={setTotalRecipes}
        likedOnly={showLikedOnly}
        myPreferenceOnly={myPreferenceOnly}
        likedIds={likedIds}
        onToggleLike={toggleLike}
      />
    </div>
  );
}
