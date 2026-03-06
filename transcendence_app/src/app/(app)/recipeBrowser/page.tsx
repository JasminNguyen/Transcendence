"use client";

import { useState } from "react";
import { RecipeDisplay } from "./RecipeDisplay";
import FormInput from "../../../components/reusable-components/InputField";
import { FilterGroup } from "../../../components/reusable-components/FilterGroup";
import { NumberSelector } from "../../../components/reusable-components/NumberSelector";
import { OrderSelector } from "../../../components/reusable-components/OrderSelector";
import React from "react";


export default function RecipeBrowser() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [order, setOrder] = useState<OrderBy>({ field: "id", direction: "asc" });
  const [totalRecipes, setTotalRecipes] = useState(0);
  const maxPage = Math.ceil(totalRecipes / pageSize);
  const where: Record<string, any> | undefined = {};

  if (searchTerm) {
    where.name = { contains: searchTerm, mode: "insensitive" };
  }
  if (dietaryFilter) {
    where.dietaries = { some: { name: dietaryFilter } };
  }
  if (!Object.keys(where).length) {
    undefined;
  }


  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <FormInput
        label=""
        name="search"
        placeholder="Type recipe name..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        classNameInput= "w-full rounded-xl bg-white px-4 py-2.5 text-blue-500 outline-none transition focus:text-blue-800 font-bold"
      />

      <FilterGroup
        options={["Vegan", "Vegetarian", "Gluten_Free","Dairy_Free"]}
        selected={dietaryFilter}
        onSelect={setDietaryFilter}
      />

      <NumberSelector label="Page" value={page} onChange={setPage} min={1} max={maxPage}/>
      <NumberSelector label="Page Size" value={pageSize} onChange={setPageSize} min={1} max={10} />   
      
      <OrderSelector
        fields={["id", "name", "createdAt"]}
        value={order}
        onChange={setOrder}
      />  

     <RecipeDisplay fields={["id", "name", "descShort"]} where={where} pagination={{page, pageSize}} orderBy={order} onTotalChange={setTotalRecipes} />
    </div>
  );
}

