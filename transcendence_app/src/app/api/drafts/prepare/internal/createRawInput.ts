import { prisma } from "@/lib/prisma";
import { RawInputSourceType } from "@prisma/client";

export async function createRawInput(
  rawText: string,
  cleanedText: string,
  hash: string,
  sourceType: RawInputSourceType,
  userId: string
): Promise<{ id: string }> {
  return prisma.rawInput.create({
    data: { rawText, sourceType, cleanedText, hash, createdById: userId },
    select: { id: true },
  });
}
