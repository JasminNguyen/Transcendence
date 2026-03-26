/**
 * POST /api/drafts/prepare
 * Creates a RawInput and a pending RecipeDraft (status: GENERATING), then returns the draftId.
 * The client should redirect to /recipeInput/drafts/[id] immediately.
 * Actual generation is driven by GET /api/drafts/[id]/generate.
 */
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";
import { preprocessRawRecipe } from "@/lib/recipeInput/preprocess";
import { PROMPT_VERSION } from "@/lib/recipeInput/draftGenerator";
import { RawInputSourceType, DraftStatus } from "@prisma/client";
import { createGeneratingDraft } from "@/lib/recipeInput/createGeneratingDraft";
import { createHash } from "node:crypto";
import { z } from "zod";

const PrepareBody = z.object({
  rawText: z.string().min(1, "rawText is required and must be a non-empty string"),
  sourceType: z.enum(["PASTE", "OCR", "URL"]).default("PASTE"),
});

/**
 * Checks whether the user has exceeded their daily AI request quota.
 * Counts non-FAILED drafts created today (since midnight local time).
 * @param userId User to check.
 * @param limit Maximum allowed requests per day.
 * @returns exceeded flag and the resetAt timestamp (next midnight).
 */
async function checkDailyRateLimit(
  userId: number,
  limit: number
): Promise<{ exceeded: boolean; resetAt: Date }> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const count = await prisma.recipeDraft.count({
    where: {
      rawInput: { createdById: userId },
      createdAt: { gte: startOfDay },
      status: { not: DraftStatus.FAILED },
    },
  });

  const resetAt = new Date(startOfDay);
  resetAt.setDate(resetAt.getDate() + 1);

  return { exceeded: count >= limit, resetAt };
}

/**
 * Creates a RawInput record and an empty RecipeDraft (status: GENERATING),
 * then returns the new draftId for the client to redirect to.
 *
 * Deduplication: hashes the cleaned text with SHA-256; if a draft with the same
 * hash and current promptVersion already exists for this user, returns that draftId
 * with reused: true instead of creating a new one.
 *
 * Rate limiting: enforces AI_REQUESTS_PER_USER_PER_DAY (default 10). Excludes
 * FAILED drafts from the count. Returns 429 with resetAt timestamp when exceeded.
 *
 * @param req Request body: { rawText: string, sourceType?: "PASTE" | "OCR" | "URL" }
 * @returns 201 { draftId } on new draft, 200 { draftId, reused: true } on dedup hit,
 *          400 on invalid input, 401 if unauthenticated, 429 if daily limit reached.
 */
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

  const existing = await prisma.rawInput.findFirst({
    where: { hash, createdById: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      drafts: {
        where: { promptVersion: PROMPT_VERSION },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (existing?.drafts[0]) {
    return NextResponse.json({ draftId: existing.drafts[0].id, reused: true });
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

  const rawInput = await prisma.rawInput.create({
    data: {
      rawText,
      sourceType: sourceType as RawInputSourceType,
      cleanedText,
      hash,
      createdById: user.id,
    },
    select: { id: true },
  });

  const draft = await createGeneratingDraft(rawInput.id);

  return NextResponse.json({ draftId: draft.id }, { status: 201 });
}
