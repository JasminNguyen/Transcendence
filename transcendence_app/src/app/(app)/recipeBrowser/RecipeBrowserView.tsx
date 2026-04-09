"use client";

/**
 * Client entrypoint for the recipe browser screen.
 * It composes selector controls, recipe results, and the page number input.
 */

import { RecipeDisplay } from "./RecipeDisplay";
import { RecipeSelector } from "./RecipeSelector";
import { useRecipeBrowser } from "./useRecipeBrowser";
import { NumberSelector } from "@/components/reusable-components/NumberSelector";

/**
 * Reads browser state from `useRecipeBrowser` and passes that state to child components.
 * Search text, dietary selection, sorting, and pagination controls all write into the same
 * state source, while `RecipeDisplay` reports the total result count back through
 * `setTotalRecipes` so `maxPage` stays accurate.
 */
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
    </div>
  );
}
