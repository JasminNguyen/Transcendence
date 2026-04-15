"use client";

import { useState } from "react";
import RecipeHeaderImage from "./RecipeHeaderImage";
import RecipeImageUpload from "./RecipeImageUpload";

export default function RecipeImageSection({
  recipeId,
  recipeName,
  imageCount,
  hasImage,
  isAuthor,
}: {
  recipeId: number;
  recipeName: string;
  imageCount: number | null;
  hasImage: boolean;
  isAuthor: boolean;
}) {
  const [imageIndex, setImageIndex] = useState(0);

  return (
    <>
      <RecipeHeaderImage
        recipeId={recipeId}
        recipeName={recipeName}
        imageCount={imageCount}
        hasImage={hasImage}
        imageIndex={imageIndex}
        setImageIndex={setImageIndex}
      />
      {isAuthor && (
        <div className="mb-2 flex justify-center">
          <RecipeImageUpload
            recipeId={recipeId}
            imageCount={imageCount}
            selectedImageIndex={imageIndex + 1}
            onDeleteSuccess={() => setImageIndex(0)}
          />
        </div>
      )}
    </>
  );
}
