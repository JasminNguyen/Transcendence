"use client";

import { useState } from "react";

type LikeRecipeButtonProps = {
  recipeId: number;
  initialLiked: boolean;
};

export default function LikeRecipeButton({ recipeId, initialLiked }: LikeRecipeButtonProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [saving, setSaving] = useState(false);

  const toggleLike = async () => {
    if (saving) return;

    const nextLiked = !liked;
    setLiked(nextLiked);
    setSaving(true);

    try {
      const response = await fetch(`/api/recipes/${recipeId}/like`, {
        method: nextLiked ? "POST" : "DELETE",
      });

      if (!response.ok) {
        setLiked(!nextLiked);
      }
    } catch {
      setLiked(!nextLiked);
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void toggleLike()}
      disabled={saving}
      className="inline-flex items-center gap-2 rounded-xl bg-blue-200 px-4 py-2 text-sm font-semibold text-blue-900 transition hover:bg-blue-300 disabled:opacity-50"
      aria-label={liked ? "Unlike recipe" : "Like recipe"}
    >
      <span aria-hidden="true">{liked ? "❤️" : "🤍"}</span>
      <span>{liked ? "Liked" : "Like"}</span>
    </button>
  );
}
