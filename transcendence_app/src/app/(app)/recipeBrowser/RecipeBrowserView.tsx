"use client";

import { RecipeDisplay } from "./RecipeDisplay";
import { RecipeSelector } from "./RecipeSelector";
import { useRecipeBrowser } from "./useRecipeBrowser";
import { NumberSelector } from "@/components/reusable-components/NumberSelector";
import { BackButton } from "@/components/reusable-components/BackButton";

export default function RecipeBrowserView() {
  const {
    searchTerm,
    setSearchTerm,
    dietaryFilter,
    setDietaryFilter,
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

  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <RecipeSelector
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        dietaryFilter={dietaryFilter}
        onDietaryChange={setDietaryFilter}
        page={page}
        pageSize={pageSize}
        maxPage={maxPage}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        order={order}
        onOrderChange={setOrder}
      />
      <RecipeDisplay
        fields={["id", "name", "descShort"]}
        where={where}
        pagination={{ page, pageSize }}
        orderBy={order}
        onTotalChange={setTotalRecipes}
      />
      <NumberSelector label="Page" value={page} onChange={setPage} min={1} max={maxPage} />
      <div className="w-full">
        <BackButton href="/userDashboard" />
      </div>
    </div>
  );
}
