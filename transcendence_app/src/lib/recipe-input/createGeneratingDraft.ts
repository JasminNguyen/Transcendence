/**
 * Shared helper for creating a GENERATING RecipeDraft.
 * Centralises the initial draft data shape so prepare and retry routes stay in sync.
 */
import { prisma } from "@/lib/prisma";
import { Prisma, DraftStatus } from "@prisma/client";
import { PROMPT_VERSION } from "@/lib/recipe-input/draftGenerator";

/**
 * Creates a new RecipeDraft in GENERATING status for the given RawInput.
 * @param rawInputId The RawInput.id to associate the new draft with.
 * @returns The new draft's id.
 */
export async function createGeneratingDraft(rawInputId: string): Promise<{ id: string }> {
  return prisma.recipeDraft.create({
    data: {
      rawInputId,
      draft: Prisma.JsonNull,
      status: DraftStatus.GENERATING,
      model: "pending",
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: {},
    },
    select: { id: true },
  });
}
