import { prisma } from "@/lib/prisma";
import { generateDraftFromText, PROMPT_VERSION } from "@/lib/recipe/draftGenerator";
import { NextResponse } from "next/server";

// POST /api/drafts/[id]/retry - Re-run AI parsing for the same raw input
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const existing = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  const cleanedText = existing.rawInput.cleanedText ?? existing.rawInput.rawText;

  const draftResult = await generateDraftFromText(cleanedText);

  const draft = await prisma.recipeDraft.create({
    data: {
      rawInputId: existing.rawInputId,
      draft: draftResult.draft,
      confidence: Number.isFinite(draftResult.draft.confidence)
        ? draftResult.draft.confidence
        : null,
      issues: draftResult.draft.issues,
      model: draftResult.model,
      promptVersion: draftResult.promptVersion,
      providerResponseMeta: draftResult.providerResponseMeta,
    },
    select: { id: true },
  });

  return NextResponse.json({ draft }, { status: 201 });
}
