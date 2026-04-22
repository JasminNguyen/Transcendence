"use client";

import { RecipeDisplay } from "../RecipeDisplay";
import { RecipeSelector } from "./RecipeSelector";
import { useRecipeBrowser } from "./useRecipeBrowser";
import { NumberSelector } from "@/components/reusable-components/NumberSelector";
import { BackButton } from "@/components/reusable-components/BackButton";
import { useLikedRecipes } from "@/lib/recipes/client_side/useLikedRecipes";
import { useSearchParams } from "next/navigation";

export default function RecipeBrowserView() {
  const searchParams = useSearchParams();
  const friendId = searchParams.get("friendId")?.trim() || undefined;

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
      <div className="w-full">
        <BackButton href="/user-dashboard" />
      </div>
      <RecipeSelector
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        dietaryFilter={dietaryFilter}
        onDietaryChange={handleDietaryChange}
        showLikedOnly={showLikedOnly}
        onShowLikedOnlyChange={setShowLikedOnly}
        myPreferenceOnly={myPreferenceOnly}
        onMyPreferenceOnlyChange={handleMyPreferenceOnlyChange}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        order={order}
        onOrderChange={setOrder}
      />
      <RecipeDisplay
        fields={["id", "name", "descShort", "imageCount"]}
        where={where}
        pagination={{ page, pageSize }}
        orderBy={order}
        friendId={friendId}
        onTotalChange={setTotalRecipes}
        likedOnly={showLikedOnly}
        myPreferenceOnly={myPreferenceOnly}
        likedIds={likedIds}
        onToggleLike={toggleLike}
      />
      <NumberSelector label="Page" value={page} onChange={setPage} min={1} max={maxPage} />
      <div className="w-full">
        <BackButton href="/user-dashboard" />
      </div>
    </div>
  );
}
