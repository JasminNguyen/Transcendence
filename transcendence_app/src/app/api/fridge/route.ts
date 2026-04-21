import { NextResponse } from "next/server";
import OpenAI from "openai";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { getUserDietaries } from "./_internal/userInfo";
import { processImages } from "./_internal/imageProcessor";
import { buildUserPromptText } from "./_internal/promptBuilder";
import { parseFridgeFormData } from "./_internal/parseFormData";
import { validateFridgeInput } from "./_internal/validateInput";
import { isRateLimited, recordSuccess } from "./_internal/rateLimiter";
import { generateRecipe } from "./_internal/generateRecipe";

/**
 * Handles fridge-to-recipe generation requests for authenticated users.
 * Validates input images, builds a user-specific prompt, and returns a generated recipe.
 */
export async function POST(req: Request) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isRateLimited(user.id)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again in an hour." },
      { status: 429 }
    );
  }

  const dietaries = await getUserDietaries(user.id);
  const { timeOption, tags, imageFiles } = await parseFridgeFormData(req);

  const validationError = validateFridgeInput({ timeOption, tags, imageFiles });
  if (validationError) {
    return NextResponse.json({ error: validationError.error }, { status: validationError.status });
  }

  const imageContents = await processImages(imageFiles);
  const userPromptText = buildUserPromptText({ timeOption, dietaries, tags });
  const recipe = await generateRecipe({ openai, imageContents, userPromptText });
  recordSuccess(user.id);

  return NextResponse.json({ recipe });
}
