/**
 * POST /api/drafts/[id]/retry
 * Creates a new GENERATING draft from the same RawInput as the referenced draft.
 * Returns immediately with the new draftId; the client redirects to the new draft
 * page which then connects to the Server-Sent Events (SSE) generate endpoint.
 */
import { prisma } from "@/lib/prisma";
import { Prisma, DraftStatus } from "@prisma/client";
import { PROMPT_VERSION } from "@/lib/recipe/draftGenerator";
import { getDraftForUser } from "../../_getDraftForUser";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { NextResponse } from "next/server";

/**
 * @param req Incoming request (used only for auth cookie extraction).
 * @param params.id The ID of the existing draft whose RawInput to reuse.
 * @returns 201 { draftId } for the new draft, 401/403/404 on auth/ownership/not-found errors.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { draft: existing, notFound, forbidden } = await getDraftForUser(id, user.id);
  if (notFound) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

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
