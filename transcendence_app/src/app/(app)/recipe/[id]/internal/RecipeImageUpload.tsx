"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function RecipeImageUpload({
  recipeId,
  imageCount,
  selectedImageIndex,
  onDeleteSuccess,
}: {
  recipeId: number;
  imageCount: number | null;
  selectedImageIndex?: number;
  onDeleteSuccess?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const hasImages = (imageCount ?? 0) > 0;

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", "recipe_image");
    formData.append("recipeId", String(recipeId));

    setUploading(true);
    setError(null);

    try {
      const res = await fetch("/api/uploads/recipe", { method: "POST", body: formData });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Upload failed");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/recipes/${recipeId}/generate-image`, { method: "POST" });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Generation failed");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const url =
        selectedImageIndex !== undefined
          ? `/api/uploads/recipe?recipeId=${recipeId}&imageIndex=${selectedImageIndex}`
          : `/api/uploads/recipe?recipeId=${recipeId}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Delete failed");
      }
      onDeleteSuccess?.();
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex gap-2">
        <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
          {uploading ? "Uploading…" : "Upload image"}
          <input
            ref={inputRef}
            type="file"
            accept="image/webp,image/jpeg,image/png"
            className="hidden"
            onChange={handleChange}
            disabled={uploading}
          />
        </label>
        {!hasImages && (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="rounded-lg border border-purple-200 bg-white px-4 py-2 text-sm font-medium text-purple-600 transition hover:bg-purple-50 disabled:opacity-50"
          >
            {generating ? "Generating…" : "Generate image"}
          </button>
        )}
        {hasImages && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete image"}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
