import { prisma } from "@/lib/prisma";
import { generateDraftFromText } from "@/lib/recipe/draftGenerator";
import { preprocessRawRecipe } from "@/lib/recipe/preprocess";
import { Prisma, RawInputSourceType } from "@prisma/client";
import { NextResponse } from "next/server";
import { buildSelect, buildWhere } from "../recipes/builders"
import { createHash } from "node:crypto";

/*Goal: Paste plain text.
 *
 *  put rawInput into the database.
 * add metadata
 *
*/
export async function GET(req: Request)
{
  const { searchParams } = new URL(req.url);

  const select = buildSelect(searchParams.get("fields"));
  const where = buildWhere(searchParams);

  const recipes = await prisma.recipe.findMany({
    select,
    where,
    orderBy: { id: "asc" },
  });

  return NextResponse.json(recipes);
}


// POST /api/drafts - Create a new recipe draft
export async function POST(req: Request) {
  let body: any;
  // 1. Safely parse JSON from the request
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }
  // 2. Extract each expected field
  const rawText = body.rawText;
  const sourceType = body.sourceType ?? RawInputSourceType.PASTE;
  const cleanedText = preprocessRawRecipe(rawText);
  const createdById = body.createdById;
  const hash = createHash("sha256").update(cleanedText).digest("hex");

  // 3. Validate that all required fields are provided
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return NextResponse.json(
      { error: "rawText is required and must be a non-empty string" },
      { status: 400 },
    );
  }

  if (
    typeof sourceType !== "string" ||
    !(sourceType in RawInputSourceType)
  ) {
    return NextResponse.json(
      {
        error: "sourceType must be one of: PASTE, OCR, URL",
      },
      { status: 400 },
    );
  }

  if (createdById !== undefined && typeof createdById !== "string") {
    return NextResponse.json(
      { error: "createdById must be a string when provided" },
      { status: 400 },
    );
  }

  // 4. Deduplicate by hash to avoid repeated LLM calls
  try {
    const existing = await prisma.rawInput.findFirst({
      where: { hash },
      orderBy: { createdAt: "desc" },
      include: {
        drafts: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (existing) {
      const latestDraft = existing.drafts[0];
      if (latestDraft) {
        return NextResponse.json(
          { rawInput: existing, draft: latestDraft, reused: true },
          { status: 200 },
        );
      }

      const draftResult = await generateDraftFromText(existing.cleanedText ?? "");
      const draft = await prisma.recipeDraft.create({
        data: {
          rawInputId: existing.id,
          draft: draftResult.draft,
          confidence: Number.isFinite(draftResult.draft.confidence)
            ? draftResult.draft.confidence
            : null,
          issues: draftResult.draft.issues,
          model: draftResult.model,
          promptVersion: draftResult.promptVersion,
          providerResponseMeta: draftResult.providerResponseMeta,
        },
        select: {
          id: true,
          rawInputId: true,
          draft: true,
          confidence: true,
          issues: true,
          model: true,
          promptVersion: true,
          createdAt: true,
        },
      });

      return NextResponse.json(
        { rawInput: existing, draft, reused: true },
        { status: 201 },
      );
    }

    const rawInput = await prisma.rawInput.create({
      data: {
        rawText,
        sourceType: sourceType as RawInputSourceType,
        cleanedText,
        hash,
        createdById,
      },
      select: {
        id: true,
        sourceType: true,
        rawText: true,
        cleanedText: true,
        hash: true,
        createdAt: true,
        createdById: true,
      },
    });

    const draftResult = await generateDraftFromText(cleanedText);
    const draft = await prisma.recipeDraft.create({
      data: {
        rawInputId: rawInput.id,
        draft: draftResult.draft,
        confidence: Number.isFinite(draftResult.draft.confidence)
          ? draftResult.draft.confidence
          : null,
        issues: draftResult.draft.issues,
        model: draftResult.model,
        promptVersion: draftResult.promptVersion,
        providerResponseMeta: draftResult.providerResponseMeta,
      },
      select: {
        id: true,
        rawInputId: true,
        draft: true,
        confidence: true,
        issues: true,
        model: true,
        promptVersion: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ rawInput, draft }, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating raw input:", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return NextResponse.json(
          { error: "createdById does not reference an existing user" },
          { status: 400 },
        );
      }
    }

    return NextResponse.json(
      { error: "Could not create raw input" },
      { status: 500 },
    );
  }
}
