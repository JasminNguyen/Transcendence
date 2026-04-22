/**
 * POST /api/drafts/prepare
 * Creates a RawInput and a pending RecipeDraft (status: GENERATING), then returns the draftId.
 * The client should redirect to /recipe-input/drafts/[id] immediately.
 * Actual generation is driven by GET /api/drafts/[id]/generate.
 */
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { preprocessRawRecipe } from "@/lib/recipe-input/preprocess";
import { createGeneratingDraft } from "@/lib/recipe-input/createGeneratingDraft";
import { createHash } from "node:crypto";
import { z } from "zod";
import { checkDailyRateLimit } from "./internal/checkDailyRateLimit";
import { findExistingDraft } from "./internal/findExistingDraft";
import { createRawInput } from "./internal/createRawInput";
import { RawInputSourceType } from "@prisma/client";
import {
  RAW_RECIPE_MAX_LENGTH,
  RAW_RECIPE_TRIMMED_MIN_LENGTH,
} from "@/lib/recipe-input/inputValidation";

const PrepareBody = z.object({
  rawText: z
    .string()
    .max(
      RAW_RECIPE_MAX_LENGTH,
      `rawText must be at most ${RAW_RECIPE_MAX_LENGTH} characters long`
    )
    .refine(
      (value) => value.trim().length >= RAW_RECIPE_TRIMMED_MIN_LENGTH,
      `rawText must contain at least ${RAW_RECIPE_TRIMMED_MIN_LENGTH} non-whitespace characters`
    ),
  sourceType: z.enum(["PASTE", "OCR", "URL"]).default("PASTE"),
});

export async function POST(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const parsed = PrepareBody.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request body" },
      { status: 400 }
    );
  }

  const { rawText, sourceType } = parsed.data;
  const cleanedText = preprocessRawRecipe(rawText);
  const hash = createHash("sha256").update(cleanedText).digest("hex");

  const existingDraftId = await findExistingDraft(hash, user.id);
  if (existingDraftId) {
    return NextResponse.json({ draftId: existingDraftId, reused: true });
  }

  const DAILY_LIMIT = Number(process.env.AI_REQUESTS_PER_USER_PER_DAY ?? "10");
  const { exceeded, resetAt } = await checkDailyRateLimit(user.id, DAILY_LIMIT);
  if (exceeded) {
    return NextResponse.json(
      {
        error: "Daily AI request limit reached",
        limit: DAILY_LIMIT,
        resetAt: resetAt.toISOString(),
      },
      { status: 429 }
    );
  }

  const rawInput = await createRawInput(
    rawText,
    cleanedText,
    hash,
    sourceType as RawInputSourceType,
    user.id
  );
  const draft = await createGeneratingDraft(rawInput.id);

  return NextResponse.json({ draftId: draft.id }, { status: 201 });
}
