import { prisma } from "@/lib/prisma";
import type { User } from "@prisma/client";

export async function getUser(): Promise<User[]> {
  return prisma.user.findMany({
    orderBy: { id: "asc" },
  });
}

export async function getUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { id },
  });
}
