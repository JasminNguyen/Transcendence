//POST -api/uploads/recipe -> uploads a recipe image file and returns the URL of the uploaded image
//DELETE -api/uploads/recipe?recipeId=X -> deletes the last image of a recipe

import { NextResponse } from "next/server";
import uploadFile from "@/lib/uploadFile";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { validateUploadRequest } from "./_internal/upload/validateUploadRequest";
import { getUploadRecipe } from "./_internal/upload/getUploadRecipe";
import { createRecipeImageRecord } from "./_internal/upload/createRecipeImageRecord";
import { parseDeleteParams } from "./_internal/delete/parseDeleteParams";
import { getOwnedRecipe } from "./_internal/delete/getOwnedRecipe";
import { resolveLastImageIndex } from "./_internal/delete/resolveLastImageIndex";
import { deleteAssetRecord } from "./_internal/delete/deleteAssetRecord";
import { deleteImageFile } from "./_internal/delete/deleteImageFile";

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized! User not logged in" }, { status: 401 });
  }

  const validated = await validateUploadRequest(request);
  if (validated instanceof NextResponse) return validated;

  const { file, kind, normalizedRecipeId, sanitizedRecipeId } = validated;

  try {
    const recipe = await getUploadRecipe(sanitizedRecipeId, user.id);
    if (recipe instanceof NextResponse) return recipe;

    const recipeImageIndex = recipe.imageCount ?? 0;

    const uploadResult = await uploadFile(file, user.id, kind, normalizedRecipeId, recipeImageIndex);
    if (uploadResult.kind !== "recipe_image") {
      throw new Error("Unexpected upload result kind for recipe image");
    }

    await createRecipeImageRecord(uploadResult.url, uploadResult.sizeBytes, recipeImageIndex, sanitizedRecipeId);

    return NextResponse.json({ message: "File uploaded successfully", url: uploadResult.url });
  } catch {
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = parseDeleteParams(request);
  if (params instanceof NextResponse) return params;

  try {
    const recipe = await getOwnedRecipe(params.recipeId, user.id);
    if (recipe instanceof NextResponse) return recipe;

    const lastIndex = resolveLastImageIndex(recipe.imageCount);
    if (lastIndex instanceof NextResponse) return lastIndex;

    await deleteAssetRecord(params.recipeId, lastIndex);
    await deleteImageFile(params.recipeId, lastIndex);

    return NextResponse.json({ message: "Image deleted successfully" });
  } catch {
    return NextResponse.json({ error: "Failed to delete image" }, { status: 500 });
  }
}
