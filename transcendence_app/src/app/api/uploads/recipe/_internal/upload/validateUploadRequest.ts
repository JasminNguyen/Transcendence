import { NextResponse } from "next/server";

const allowedRecipeMimeTypes = new Set(["image/webp", "image/jpeg", "image/png"]);
const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export type ValidRequest = {
  file: File;
  kind: string;
  normalizedRecipeId: string;
  sanitizedRecipeId: number;
};

export async function validateUploadRequest(
  request: Request
): Promise<ValidRequest | NextResponse> {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const kind = formData.get("kind") as string | null;
  const recipeId = formData.get("recipeId") as string | null;

  if (!file || !kind || !recipeId) {
    return NextResponse.json(
      { error: "Missing file, kind, or recipeId in the request" },
      { status: 400 }
    );
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File is too large. Maximum size is 10 MB." },
      { status: 400 }
    );
  }
  if (!/^\d+$/.test(recipeId)) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const sanitizedRecipeId = Number.parseInt(recipeId, 10);
  if (!Number.isInteger(sanitizedRecipeId) || sanitizedRecipeId <= 0) {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const normalizedRecipeId = String(sanitizedRecipeId);

  if (kind !== "recipe_image") {
    return NextResponse.json({ error: "Invalid kind for recipe upload" }, { status: 400 });
  }
  if (!allowedRecipeMimeTypes.has(file.type)) {
    return NextResponse.json(
      { error: "Invalid recipe image file type. Allowed types: WEBP, JPEG, PNG" },
      { status: 400 }
    );
  }

  return { file, kind, normalizedRecipeId, sanitizedRecipeId };
}
