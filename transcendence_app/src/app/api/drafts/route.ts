import { prisma } from "@/lib/prisma";
import { generateDraftFromText, PROMPT_VERSION } from "@/lib/recipe/draftGenerator";
import { preprocessRawRecipe } from "@/lib/recipe/preprocess";
import { Prisma, RawInputSourceType } from "@prisma/client";
import { buildUnitLookup, resolveDraftUnits } from "@/lib/recipe/draftGenerator.resolveUnit";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/authCookie";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized"}, { status: 401 });
  const { id } = await params;
  const draft = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });
  if (!draft) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (draft.rawInput.createdById !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(draft);
}

// POST /api/drafts - Create a new recipe draft
export async function POST(req: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized"}, { status: 401 });
  let body: any;
  // 1. Safely parse JSON from the request
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }
  // 2. Extract each expected field
  const rawText = body.rawText;
  const sourceType = body.sourceType ?? "PASTE";
  const createdById = user.id;

  // 3. Validate that all required fields are provided before any expensive work
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return NextResponse.json(
      { error: "rawText is required and must be a non-empty string" },
      { status: 400 }
    );
  }

  const VALID_SOURCE_TYPES = ["PASTE", "OCR", "URL"] as const;
  if (!VALID_SOURCE_TYPES.includes(sourceType)) {
    return NextResponse.json(
      { error: "sourceType must be one of: PASTE, OCR, URL" },
      { status: 400 }
    );
  }

  const cleanedText = preprocessRawRecipe(rawText);
  const hash = createHash("sha256").update(cleanedText).digest("hex");

  // 4. Deduplicate by hash to avoid repeated LLM calls
  try {
    const existing = await prisma.rawInput.findFirst({
      where: { hash },
      orderBy: { createdAt: "desc" },
      include: {
        drafts: {
          where: { promptVersion: PROMPT_VERSION },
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
          { status: 200 }
        );
      }
      const units = await prisma.unit.findMany({
        select: { id: true, symbol: true, name: true, aliases: true },
      });
      const unitLookup = buildUnitLookup(units);

      const draftResult = await generateDraftFromText(existing.cleanedText ?? "");
      if (draftResult.rejected) {
        return NextResponse.json({ error: "Input is not a cooking recipe." }, { status: 422 });
      }
      const enrichedDraft = resolveDraftUnits(draftResult.draft, unitLookup);
      const draft = await prisma.recipeDraft.create({
        data: {
          rawInputId: existing.id,
          draft: enrichedDraft,
          confidence: Number.isFinite(enrichedDraft.confidence) ? enrichedDraft.confidence : null,
          issues: enrichedDraft.issues,
          model: draftResult.model,
          promptVersion: draftResult.promptVersion,
          providerResponseMeta: draftResult.providerResponseMeta as Prisma.InputJsonValue,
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

      return NextResponse.json({ rawInput: existing, draft, reused: true }, { status: 201 });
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
    if (draftResult.rejected) {
      return NextResponse.json({ error: "Input is not a cooking recipe." }, { status: 422 });
    }

    const units = await prisma.unit.findMany({
      select: { id: true, symbol: true, name: true, aliases: true },
    });
    const unitLookup = buildUnitLookup(units);
    const enrichedDraft = resolveDraftUnits(draftResult.draft, unitLookup);

    const draft = await prisma.recipeDraft.create({
      data: {
        rawInputId: rawInput.id,
        draft: enrichedDraft,
        confidence: Number.isFinite(enrichedDraft.confidence) ? enrichedDraft.confidence : null,
        issues: enrichedDraft.issues,
        model: draftResult.model,
        promptVersion: draftResult.promptVersion,
        providerResponseMeta: draftResult.providerResponseMeta as Prisma.InputJsonValue,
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

    return NextResponse.json({ error: "Could not create raw input" }, { status: 500 });
  }
}

const PatchBody = z.object({
  draft: z.object({
    meta: z.object({
      title: z.string().nullable(),
      servings: z.string().nullable(),
      time: z.string().nullable(),
    }),
    ingredients: z.array(
      z.object({
        originalLine: z.string(),
        quantityRaw: z.string().nullable(),
        unitRaw: z.string().nullable(),
        nameRaw: z.string().nullable(),
        noteRaw: z.string().nullable(),
        parseStatus: z.string(),
        confidence: z.number().nullable().optional(),
      })
    ),
    steps: z.array(
      z.object({
        text: z.string(),
        confidence: z.number().nullable().optional(),
      })
    ),
    issues: z.array(
      z.object({
        code: z.string(),
        message: z.string(),
        severity: z.enum(["info", "warning", "error"]),
      })
    ),
    confidence: z.number(),
  }),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.rawInput.createdById !== user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = PatchBody.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error }, { status: 400 });

  const updated = await prisma.recipeDraft.update({
    where: { id },
    data: { draft: body.data.draft },
  });
  return NextResponse.json({ id: updated.id });
}
