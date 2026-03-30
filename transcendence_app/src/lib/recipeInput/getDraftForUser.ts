/**
 * Shared helper for draft ownership resolution.
 * Fetches a RecipeDraft by ID and verifies the requesting user owns it.
 * Returns a discriminated union so callers can handle not-found and forbidden separately.
 */
import { prisma } from "@/lib/prisma";

/**
 * Looks up a RecipeDraft and checks it belongs to the given user.
 * Ownership is determined via rawInput.createdById (never trusted from request body).
 * @param id RecipeDraft.id to look up.
 * @param userId The authenticated user's ID.
 * @returns { draft, notFound: false, forbidden: false } on success,
 *          { draft: null, notFound: true, ... } if not found,
 *          { draft: null, ..., forbidden: true } if owned by a different user.
 */
export async function getDraftForUser(id: string, userId: string) {
  const draft = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });
  if (!draft) return { draft: null, notFound: true, forbidden: false } as const;
  if (draft.rawInput.createdById !== userId)
    return { draft: null, notFound: false, forbidden: true } as const;
  return { draft, notFound: false, forbidden: false } as const;
}
