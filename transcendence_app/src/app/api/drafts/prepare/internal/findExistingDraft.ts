import { prisma } from "@/lib/prisma";
import { PROMPT_VERSION } from "@/lib/recipe-input/draftGenerator";

/**
 * Looks up an existing RawInput+Draft pair for deduplication.
 * Returns the draft id if a matching hash + promptVersion already exists for this user.
 */
export async function findExistingDraft(hash: string, userId: string): Promise<string | null> {
  const existing = await prisma.rawInput.findFirst({
    where: { hash, createdById: userId },
    orderBy: { createdAt: "desc" },
    include: {
      drafts: {
        where: { promptVersion: PROMPT_VERSION },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  return existing?.drafts[0]?.id ?? null;
}
