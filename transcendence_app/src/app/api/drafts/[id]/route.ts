import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { z } from "zod";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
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
  return NextResponse.json(draft);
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
