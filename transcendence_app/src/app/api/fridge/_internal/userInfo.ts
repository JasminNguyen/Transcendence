import { prisma } from "@/lib/prisma";

/**
 * Loads dietary preference names for a user and converts underscores to spaces.
 *
 * @param userId - Authenticated user identifier.
 * @returns List of dietary preference labels for prompt construction.
 */
export async function getUserDietaries(userId: string): Promise<string[]> {
  const userWithDietaries = await prisma.user.findUnique({
    where: { id: userId },
    select: { dietaries: { select: { name: true } } },
  });
  return userWithDietaries?.dietaries.map((d) => d.name.replace(/_/g, " ")) ?? [];
}
