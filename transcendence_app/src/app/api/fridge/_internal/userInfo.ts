import { prisma } from "@/lib/prisma";

export async function getUserDietaries(userId: string): Promise<string[]> {
  const userWithDietaries = await prisma.user.findUnique({
    where: { id: userId },
    select: { dietaries: { select: { name: true } } },
  });
  return userWithDietaries?.dietaries.map((d) => d.name.replace(/_/g, " ")) ?? [];
}
