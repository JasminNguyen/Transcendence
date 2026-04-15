"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

type RecipeHeaderImageProps = {
  recipeId: number;
  recipeName: string;
  imageCount: number | null;
  hasImage: boolean;
};

export default function RecipeHeaderImage({
  recipeId,
  recipeName,
  imageCount,
  hasImage,
}: RecipeHeaderImageProps) {
  const maxImages = useMemo(() => Math.max(1, imageCount ?? 1), [imageCount]);
  const [imageIndex, setImageIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  if (!hasImage || failed) return null;

  return (
    <div className="relative w-full aspect-[4/3] mb-4">
      <Image
        src={`/recipes/${recipeId}/${imageIndex}.webp`}
        alt={recipeName}
        fill
        unoptimized
        className={`object-contain rounded-lg ${maxImages > 1 ? "cursor-pointer" : ""}`}
        onClick={() => {
          if (maxImages > 1) {
            setImageIndex((prev) => (prev + 1) % maxImages);
          }
        }}
        onError={() => {
          if (imageIndex !== 0) setImageIndex(0);
          else setFailed(true);
        }}
      />

      {maxImages > 1 && (
        <div className="absolute bottom-2 right-2 flex items-center gap-2">
          <button
            type="button"
            className="rounded-lg bg-white/80 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white"
            onClick={() => setImageIndex((prev) => (prev - 1 + maxImages) % maxImages)}
          >
            Prev
          </button>
          <button
            type="button"
            className="rounded-lg bg-white/80 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white"
            onClick={() => setImageIndex((prev) => (prev + 1) % maxImages)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
