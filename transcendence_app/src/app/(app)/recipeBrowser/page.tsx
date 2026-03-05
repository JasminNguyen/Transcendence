"use client";

import { useState } from "react";
import { RecipeDisplay } from "./RecipeDisplay";
import FormInput from "../../../components/reusable-components/InputField";
 
import React from "react";

interface BoxProps {
  label: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => void;
  selected?: boolean; // optional highlight when active
  className?: string; // allow extra styling
}

export const Box: React.FC<BoxProps> = ({
  label,
  onClick,
  selected = false,
  className = "",
}) => {
  return (
    <div
      onClick={onClick}
      className={`
        cursor-pointer
        px-4 py-2 rounded-full text-sm font-medium
        transition-all duration-200
        select-none
        ${selected ? "bg-blue-600 text-white" : "bg-blue-100 text-blue-800 hover:bg-blue-200"}
        ${className}
      `}
    >
      {label}
    </div>
  );
};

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

      {/* Dietary filter buttons */}
      <div className="flex gap-2">
        {["Vegan", "Vegetarian", "Gluten_Free", "Dairy_Free"].map((diet) => (
          <Box
            key={diet}
            label={diet}
            onClick={() =>
              setDietaryFilter(diet === dietaryFilter ? null : diet)
            }
            selected={diet === dietaryFilter}
          />
        ))}
      </div>

      <RecipeDisplay fields={["id", "name", "descShort"]} where={where} />
    </div>
  );
}
