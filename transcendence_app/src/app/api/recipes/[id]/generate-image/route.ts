import { NextResponse } from "next/server";
import OpenAI from "openai";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";
import { buildImagePrompt } from "@/app/api/admin/generate-image/_internal/buildImagePrompt";
import { generateImage } from "@/app/api/admin/generate-image/_internal/generateImage";
import { saveImage } from "@/app/api/admin/generate-image/_internal/saveImage";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recipeId = parseInt((await params).id, 10);
  if (isNaN(recipeId)) return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });

  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, authorId: user.id },
    select: {
      name: true,
      desc: true,
      imageCount: true,
      ingredients: {
        select: { ingredient: { select: { name: true } }, position: true },
        orderBy: { position: "asc" },
        take: 4,
      },
      steps: {
        select: { text: true },
        orderBy: { position: "asc" },
      },
    },
  });

  if (!recipe)
    return NextResponse.json({ error: "Recipe not found or not owned by user" }, { status: 404 });
  if ((recipe.imageCount ?? 0) > 0)
    return NextResponse.json({ error: "Image already exists" }, { status: 409 });

  const DAILY_LIMIT = 3;
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const dailyCount = await prisma.asset.count({
    where: { kind: "RECIPE_IMAGE", recipe: { authorId: user.id }, createdAt: { gte: since } },
  });
  if (dailyCount >= DAILY_LIMIT) {
    return NextResponse.json({ error: "Daily generation limit reached (3/day)" }, { status: 429 });
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  let buffer: Buffer;
  try {
    buffer = await generateImage(
      openai,
      buildImagePrompt(recipe.name, recipe.desc, recipe.ingredients, recipe.steps)
    );
  } catch {
    return NextResponse.json({ error: "Image generation failed" }, { status: 500 });
  }

  await saveImage(recipeId, buffer);
  return NextResponse.json({ ok: true });
}
