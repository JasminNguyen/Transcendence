import { NextResponse } from "next/server";
import { mkdirSync } from "fs";
import { join } from "path";
import OpenAI from "openai";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import checkUserLoggedIn from "@/lib/authCookie";

export async function POST(req: Request) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  await checkUserLoggedIn();

  const { recipeId } = await req.json();
  if (typeof recipeId !== "number") {
    return NextResponse.json({ error: "Invalid recipeId" }, { status: 400 });
  }

  const recipe = await prisma.recipe.findUnique({
    where: { id: recipeId },
    select: { name: true, desc: true },
  });

  if (!recipe) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  const prompt = `Appetizing food photography of ${recipe.name}. ${recipe.desc ?? ""}. White background, professional lighting.`;

  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt,
    n: 1,
    size: "1024x1024",
    quality: "standard",
    response_format: "b64_json",
  });

  const b64 = response.data?.[0]?.b64_json;
  if (!b64) {
    return NextResponse.json({ error: "No image returned" }, { status: 500 });
  }

  const buffer = Buffer.from(b64, "base64");
  const dir = join(process.cwd(), "public", "recipes", String(recipeId));
  mkdirSync(dir, { recursive: true });
  await sharp(buffer).webp().toFile(join(dir, "0.webp"));

  await prisma.recipe.update({
    where: { id: recipeId },
    data: { imageCount: 1 },
  });

  return NextResponse.json({ ok: true });
}
