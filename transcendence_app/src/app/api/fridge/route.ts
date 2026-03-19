import { NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authCookie";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userWithDietaries = await prisma.user.findUnique({
    where: { id: user.id },
    select: { dietaries: { select: { name: true } } },
  });
  const dietaries = userWithDietaries?.dietaries.map((d) => d.name.replace(/_/g, " ")) ?? [];

  const formData = await req.formData();
  const timeOption = formData.get("timeOption") as string;
  const tagsRaw = formData.get("tags") as string | null;
  const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()) : [];
  const imageFiles = formData.getAll("images") as File[];

  if (imageFiles.length === 0) {
    return NextResponse.json({ error: "No images provided" }, { status: 400 });
  }

  const imageContents = await Promise.all(
    imageFiles.map(async (file) => {
      const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      return {
        type: "image_url" as const,
        image_url: { url: `data:${file.type};base64,${b64}` },
      };
    })
  );

  const timeInstruction =
    timeOption === "fast"
      ? "The recipe must be ready in under 30 minutes."
      : "Time is not a constraint — feel free to suggest an elaborate dish.";

  const dietaryInstruction =
    dietaries.length > 0
      ? `The user follows these dietary restrictions: ${dietaries.join(", ")}. Respect them strictly.`
      : "";

  const tagInstruction =
    tags.length > 0
      ? `The recipe style should match: ${tags.join(", ")}.`
      : "";

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content:
          "You are a creative chef. Analyze the fridge photos provided, identify the visible ingredients, and generate one recipe using them. Format your response with: a recipe name, a bullet list of ingredients with quantities, and numbered steps.",
      },
      {
        role: "user",
        content: [
          ...imageContents,
          {
            type: "text",
            text: `${timeInstruction} ${dietaryInstruction} ${tagInstruction} Please generate a recipe based on what you see.`,
          },
        ],
      },
    ],
    max_tokens: 800,
  });

  const recipe = response.choices[0]?.message?.content ?? "No recipe generated.";
  return NextResponse.json({ recipe });
}
