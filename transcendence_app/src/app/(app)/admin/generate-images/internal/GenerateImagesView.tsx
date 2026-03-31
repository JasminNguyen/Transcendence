"use client";

import { useState } from "react";

type RecipeRow = {
  id: number;
  name: string;
  hasImage: boolean;
};

type Status = "idle" | "loading" | "done" | "error";

function buttonLabel(status: Status, hasImage: boolean): string {
  if (status === "loading") return "Generating…";
  if (status === "error") return "Retry";
  return hasImage ? "Regenerate" : "Generate";
}

export default function GenerateImagesView({ recipes }: { recipes: RecipeRow[] }) {
  const [statuses, setStatuses] = useState<Record<number, Status>>({});

  const generate = async (recipeId: number) => {
    setStatuses((s) => ({ ...s, [recipeId]: "loading" }));
    try {
      const res = await fetch("/api/admin/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId }),
      });
      setStatuses((s) => ({ ...s, [recipeId]: res.ok ? "done" : "error" }));
    } catch {
      setStatuses((s) => ({ ...s, [recipeId]: "error" }));
    }
  };

  return (
    <div className="space-y-3">
      {recipes.map((recipe) => {
        const status = statuses[recipe.id] ?? "idle";
        const hasImage = status === "done" ? true : recipe.hasImage;

        return (
          <div
            key={recipe.id}
            className="flex items-center justify-between bg-white rounded-xl px-5 py-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">{hasImage ? "✅" : "❌"}</span>
              <span className="font-medium text-gray-800">{recipe.name}</span>
            </div>

            <button
              type="button"
              disabled={status === "loading"}
              onClick={() => generate(recipe.id)}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-wait transition-colors"
            >
              {buttonLabel(status, hasImage)}
            </button>
          </div>
        );
      })}
    </div>
  );
}
