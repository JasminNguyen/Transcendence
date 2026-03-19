import OpenAI from "openai";
import { SYSTEM_PROMPT } from "./promptBuilder";

type ImageContent = { type: "image_url"; image_url: { url: string } };

export async function generateRecipe({
  openai,
  imageContents,
  userPromptText,
}: {
  openai: OpenAI;
  imageContents: ImageContent[];
  userPromptText: string;
}): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          ...imageContents,
          { type: "text", text: userPromptText },
        ],
      },
    ],
    max_tokens: 800,
  });

  return response.choices[0]?.message?.content ?? "No recipe generated.";
}
