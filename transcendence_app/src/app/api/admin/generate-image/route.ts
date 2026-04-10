import { NextResponse } from "next/server";
import OpenAI from "openai";
import checkUserLoggedIn from "@/lib/authCookie";
import { fetchRecipe } from "./_internal/fetchRecipe";
import { buildImagePrompt } from "./_internal/buildImagePrompt";
import { generateImage } from "./_internal/generateImage";
import { saveImage } from "./_internal/saveImage";

export async function POST(req: Request) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  await checkUserLoggedIn();

  const { recipeId } = await req.json();
  if (typeof recipeId !== "number") {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const recipe = await fetchRecipe(recipeId);
  if (!recipe) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  const prompt = buildImagePrompt(recipe.name, recipe.desc, recipe.ingredients, recipe.steps);

  let buffer: Buffer;
  try {
    buffer = await generateImage(openai, prompt);
  } catch {
    return NextResponse.json({ error: "No image returned" }, { status: 500 });
  }

  await saveImage(recipeId, buffer);

  return NextResponse.json({ ok: true });
}
