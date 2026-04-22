import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Checks whether two users have an accepted friendship.
 *
 * Friendships are stored as mirrored rows in this project, but this helper
 * checks both directions so callers do not need to know which side owns the row.
 */
export default async function areUsersFriends(userId: string, friendId: string): Promise<boolean> {
  if (!userId || !friendId || userId === friendId) return false;

  const friendship = await prisma.friendship.findFirst({
    where: {
      OR: [
        { userIdA: userId, userIdB: friendId },
        { userIdA: friendId, userIdB: userId },
      ],
    },
    select: { id: true },
  });

  return Boolean(friendship);
}
