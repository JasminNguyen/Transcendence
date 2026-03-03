"use client";

import { useState } from "react";
import { RecipeDisplay } from "./RecipeDisplay";

export default function RecipeBrowser() {
  const [search, setSearch] = useState("");

  const where = search
    ? { name: { contains: search,
        mode: "insensitive"} }
    : undefined;

  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
      
      <input
        type="text"
        placeholder="Search by name..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-6 p-2 border rounded w-full"
      />

      <RecipeDisplay
        fields={["id", "name", "descShort"]}
        where={where}
      />
    </div>
  );
}
