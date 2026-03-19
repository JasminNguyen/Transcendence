import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { generateDraftFromText, PROMPT_VERSION } from "@/lib/recipe/draftGenerator";
import { buildUnitLookup, resolveDraftUnits } from "@/lib/recipe/draftGenerator.resolveUnit";
import { NextResponse } from "next/server";
import checkUserLoggedIn from "@/lib/authCookie";

// POST /api/drafts/[id]/retry - Re-run AI parsing for the same raw input
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await checkUserLoggedIn();
  const existing = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }
  if (existing.rawInput.createdById !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const cleanedText = existing.rawInput.cleanedText ?? existing.rawInput.rawText;

  const units = await prisma.unit.findMany({
    select: { id: true, symbol: true, name: true, aliases: true },
  });
  const unitLookup = buildUnitLookup(units);

  const draftResult = await generateDraftFromText(cleanedText);
  if (draftResult.rejected) {
    return NextResponse.json({ error: "Input is not a cooking recipe." }, { status: 422 });
  }
  const enrichedDraft = resolveDraftUnits(draftResult.draft, unitLookup);

  const draft = await prisma.recipeDraft.create({
    data: {
      rawInputId: existing.rawInputId,
      draft: enrichedDraft,
      confidence: Number.isFinite(enrichedDraft.confidence) ? enrichedDraft.confidence : null,
      issues: enrichedDraft.issues,
      model: draftResult.model,
      promptVersion: draftResult.promptVersion,
      providerResponseMeta: draftResult.providerResponseMeta as Prisma.InputJsonValue,
    },
    select: { id: true },
  });

  return NextResponse.json({ draft }, { status: 201 });
}
