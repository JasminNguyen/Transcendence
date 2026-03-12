"use client";

import { useEffect } from "react";
import { useState } from "react";
import { RecipeDisplay } from "./RecipeDisplay";
import { RecipeSelector } from "./RecipeSelector";
import type { OrderBy } from "./RecipeDisplay";
import type { Recipe } from "@prisma/client";

export default function RecipeBrowser() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [order, setOrder] = useState<OrderBy<keyof Recipe>>({ field: "id", direction: "asc" });
  const [totalRecipes, setTotalRecipes] = useState(0);
  const maxPage = Math.max(1, Math.ceil(totalRecipes / pageSize));
  let where: Record<string, any> | undefined = {};

  if (searchTerm) {
    where.name = { contains: searchTerm, mode: "insensitive" };
  }
  if (dietaryFilter) {
    where.dietaries = { some: { name: dietaryFilter } };
  }
  if (!Object.keys(where).length) {
    where = undefined;
  }
  useEffect(() => {
    if (page > maxPage) {
      setPage(maxPage || 1);
    }
  }, [maxPage, page]);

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
    </div>
  );
}
