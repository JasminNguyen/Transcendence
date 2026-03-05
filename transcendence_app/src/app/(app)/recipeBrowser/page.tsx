"use client";

import { useState } from "react";
import { RecipeDisplay } from "./RecipeDisplay";
import FormInput from "../../../components/reusable-components/InputField";
import { FilterGroup } from "../../../components/reusable-components/FilterGroup";
import React from "react";

export default function RecipeBrowser() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState<string | null>(null);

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
        label="Search Recipes"
        name="search"
        placeholder="Type recipe name..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      <FilterGroup
        options={["Vegan", "Vegetarian", "Gluten_Free","Dairy_Free"]}
        selected={dietaryFilter}
        onSelect={setDietaryFilter}
      />

      <RecipeDisplay fields={["id", "name", "descShort"]} where={where} />
    </div>
  );
}

