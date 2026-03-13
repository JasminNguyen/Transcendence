"use client";
import { useState, useEffect, useCallback } from "react";

/**
 * Fetches and manages the current user's liked recipe IDs.
 * Provides helpers to optimistically toggle likes.
 */
export function useLikedRecipes() {
  const [likedIds, setLikedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/recipes/likes")
      .then((res) => res.json())
      .then((data: { ids: number[] }) => setLikedIds(new Set(data.ids)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleLike = useCallback(
    async (recipeId: number) => {
      const isLiked = likedIds.has(recipeId);

      // Optimistic update
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (isLiked) next.delete(recipeId);
        else next.add(recipeId);
        return next;
      });

      try {
        await fetch(`/api/recipes/${recipeId}/like`, {
          method: isLiked ? "DELETE" : "POST",
        });
      } catch {
        // Revert on failure
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (isLiked) next.add(recipeId);
          else next.delete(recipeId);
          return next;
        });
      }
    },
    [likedIds]
  );

  return { likedIds, loading, toggleLike };
}
