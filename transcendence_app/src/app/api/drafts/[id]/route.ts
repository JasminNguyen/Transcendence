/**
 * Draft resource endpoint: GET, PATCH, DELETE for a single RecipeDraft.
 * All operations require authentication and ownership (via getDraftForUser).
 */
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { getDraftForUser } from "@/lib/recipe-input/getDraftForUser";
import { z } from "zod";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { draft, notFound, forbidden } = await getDraftForUser(id, user.id);
  if (notFound) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(draft);
}

const PatchBody = z.object({
  draft: z.object({
    meta: z.object({
      title: z.string().nullable(),
      servings: z.string().nullable(),
      time: z.string().nullable(),
      descShort: z.string().nullable(),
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
        resolvedUnitId: z.number().nullable().optional(),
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

/**
 * Saves user edits to the draft JSON blob.
 * Validates the full draft shape with Zod before writing.
 * Note: resolvedUnitId is not re-resolved on edit — the stored value from initial
 * generation is preserved or discarded depending on what the client sends.
 * @param req Request body: { draft: DraftRecipe }
 * @returns 200 { id } on success, 400 on validation failure, 401/403/404 on auth/ownership/not-found.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const { notFound, forbidden } = await getDraftForUser(id, user.id);
  if (notFound) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const body = PatchBody.safeParse(payload);
  if (!body.success) {
    return NextResponse.json(
      {
        error: body.error.issues[0]?.message ?? "Invalid request body",
        issues: body.error.issues.map((issue) => ({
          path: issue.path,
          message: issue.message,
          code: issue.code,
        })),
      },
      { status: 400 }
    );
  }

  const updated = await prisma.recipeDraft.update({
    where: { id },
    data: { draft: body.data.draft },
  });
  return NextResponse.json({ id: updated.id });
}

/**
 * Deletes the RecipeDraft row. The associated RawInput is intentionally preserved
 * to maintain the deduplication hash for future submissions.
 * @param _req Unused (only auth cookie is read).
 * @param params.id The RecipeDraft.id to delete.
 * @returns 200 { success: true }, 401/403/404 on auth/ownership/not-found errors.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const { notFound, forbidden } = await getDraftForUser(id, user.id);
  if (notFound) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.recipeDraft.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
