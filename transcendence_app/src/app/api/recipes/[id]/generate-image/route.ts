import { NextResponse } from "next/server";
import OpenAI from "openai";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { buildImagePrompt } from "@/app/api/admin/generate-image/_internal/buildImagePrompt";
import { generateImage } from "@/app/api/admin/generate-image/_internal/generateImage";
import { fetchRecipeEligibleForImageGeneration } from "./_internal/fetchRecipeEligibleForImageGeneration";
import { checkDailyImageGenerationLimit } from "./_internal/checkDailyImageGenerationLimit";
import { acquireImageGenerationLock, releaseImageGenerationLock } from "./_internal/imageLock";
import { finalizeImageGeneration } from "./_internal/finalizeImageGeneration";
import { logger } from "@/lib/logger";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recipeId = parseInt((await params).id, 10);
  if (isNaN(recipeId)) return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });

  const recipeOrError = await fetchRecipeEligibleForImageGeneration(recipeId, user.id);
  if (recipeOrError instanceof NextResponse) return recipeOrError;
  const recipe = recipeOrError;

  const rateLimitError = await checkDailyImageGenerationLimit(user.id);
  if (rateLimitError) return rateLimitError;

  const locked = await acquireImageGenerationLock(recipeId, user.id);
  if (!locked) {
    return NextResponse.json(
      { error: "Image generation already in progress or image already exists" },
      { status: 409 }
    );
  }

  // From this point on, we own the lock — always release it on failure
  let buffer: Buffer;
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    buffer = await generateImage(
      openai,
      buildImagePrompt(recipe.name, recipe.desc, recipe.ingredients, recipe.steps)
    );
  } catch (err) {
    logger.error("[generate-image] OpenAI generation failed:", err);
    await releaseImageGenerationLock(recipeId);
    return NextResponse.json({ error: "Image generation failed" }, { status: 500 });
  }

  const saveError = await finalizeImageGeneration(recipeId, user.id, buffer);
  if (saveError) return saveError;

  return NextResponse.json({ ok: true });
}
