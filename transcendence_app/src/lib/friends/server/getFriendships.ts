/**
 * Server-side loader for accepted friendships of the logged-in user.
 *
 * This module reads friendship rows from Prisma and maps them into the
 * flatter shape that the friend-browser UI consumes.
 */
import "server-only";

import { prisma } from "@/lib/prisma";
import isUserOnline from "@/lib/onlineStatus";
import type { FriendshipRow, FriendshipsData } from "@/lib/friends/types";

/**
 * Scalar fields selected directly from the Friendship row.
 *
 * These values belong to the friendship record itself, not to the related
 * friend user. Keeping the select small makes the query easier to read and
 * avoids loading unnecessary data.
 */
const DEFAULT_FRIEND_SELECT = {
  id: true,
  userIdB: true,
  createdAt: true,
} as const;

/**
 * Public fields selected from the related friend user.
 *
 * In this query the friend is loaded through the `userB` relation, so we
 * only select the user fields that are needed by the UI.
 */
const DEFAULT_USER_SELECT = {
  id: true,
  username: true,
  email: true,
  country: true,
  lastSeenAt: true,
} as const;

/**
 * Converts one nested Prisma friendship result into a flat UI row.
 *
 * Prisma returns the related friend under `userB`. This helper hides that
 * database-specific structure so the UI can work with a simpler row object.
 */
function mapFriendshipToRow(request: {
  id: string;
  createdAt: Date;
  userB: {
    id: string;
    username: string;
    email: string;
    country: string | null;
    lastSeenAt: Date | null;
  };
}): FriendshipRow {
  return {
    friendshipId: request.id,
    friendId: request.userB.id,
    friendUsername: request.userB.username,
    friendEmail: request.userB.email,
    friendCountry: request.userB.country,
    createdAt: request.createdAt.toISOString(),
    lastSeenAt: request.userB.lastSeenAt?.toISOString() ?? null,
    isOnline: isUserOnline(request.userB.lastSeenAt),
  };
}

/**
 * Loads all friendships for which the logged-in user is stored as `userIdA`.
 *
 * In this project a friendship is represented by mirrored database rows.
 * This loader reads the row that starts from the logged-in user and includes
 * the related `userB` record, which is the friend shown in the UI.
 *
 * The function runs on the server, so the page can await it during rendering
 * and pass the prepared data to a client component as props.
 *
 * @param loggedInUserId ID of the already authenticated user.
 * @returns Flat friendship rows plus the total number of loaded friendships.
 */
export default async function getFriendships(loggedInUserId: string): Promise<FriendshipsData> {
  try {
    const requests = await prisma.friendship.findMany({
      where: {
        userIdA: loggedInUserId,
      },
      select: {
        ...DEFAULT_FRIEND_SELECT,
        userB: {
          select: {
            ...DEFAULT_USER_SELECT,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return {
      friendships: requests.map(mapFriendshipToRow),
      total: requests.length,
    };
  } catch (error) {
    throw new Error("Failed to load accepted friendships");
  }
}
