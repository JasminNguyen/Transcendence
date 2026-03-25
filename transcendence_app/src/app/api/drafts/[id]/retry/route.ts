import { prisma } from "@/lib/prisma";
import { Prisma, DraftStatus } from "@prisma/client";
import { PROMPT_VERSION } from "@/lib/recipe/draftGenerator";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { NextResponse } from "next/server";

// POST /api/drafts/[id]/retry — Create a new GENERATING draft from the same raw input.
// Returns immediately; client redirects to the new draft page which streams generation via SSE.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

  const newDraft = await prisma.recipeDraft.create({
    data: {
      rawInputId: existing.rawInputId,
      draft: Prisma.JsonNull,
      status: DraftStatus.GENERATING,
      model: "pending",
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: {},
    },
    select: { id: true },
  });

  return NextResponse.json({ draftId: newDraft.id }, { status: 201 });
}
