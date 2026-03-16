"use client";
import { useState, useEffect, useCallback, useRef } from "react";

/**
 * Fetches and manages the current user's liked recipe IDs.
 * Provides helpers to optimistically toggle likes.
 */
export function useLikedRecipes() {
  const [likedIds, setLikedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  // Ref always holds the latest likedIds so toggleLike avoids stale closures.
  const likedIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    likedIdsRef.current = likedIds;
  }, [likedIds]);

  useEffect(() => {
    fetch("/api/recipes/likes")
      .then((res) => {
        if (!res.ok) return undefined;
        return res.json() as Promise<{ ids: number[] }>;
      })
      .then((data) => {
        if (data?.ids) setLikedIds(new Set(data.ids));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleLike = useCallback(async (recipeId: number) => {
    // Read from ref to avoid stale closure when toggled quickly.
    const isLiked = likedIdsRef.current.has(recipeId);

    // Optimistic update
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (isLiked) next.delete(recipeId);
      else next.add(recipeId);
      return next;
    });

    const revert = () =>
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (isLiked) next.add(recipeId);
        else next.delete(recipeId);
        return next;
      });

    try {
      const response = await fetch(`/api/recipes/${recipeId}/like`, {
        method: isLiked ? "DELETE" : "POST",
      });
      if (!response.ok) revert();
    } catch {
      revert();
    }
  }, []);

  return { likedIds, loading, toggleLike };
}
