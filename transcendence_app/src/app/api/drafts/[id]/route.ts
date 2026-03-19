import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";

// DELETE /api/drafts/[id] - Discard a draft (keeps RawInput for deduplication)
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const draft = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });

  if (!draft) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (draft.rawInput.createdById !== user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.recipeDraft.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
