import { getAuthenticatedUser } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

/**
 * Route handler for `GET /api/friend-requests/sent`.
 *
 * This route returns all open friend requests sent by the currently logged-in user.
 * The underlying database rows live in the `FriendRequest` model, but the UI also
 * needs a small amount of data from the related `receiver` user.
 *
 * Important Prisma background:
 * Prisma does not automatically load relation data such as `receiver`.
 * If we want data from the related `User` model, we must request that relation
 * explicitly in the query.
 *
 * We use nested `select` instead of `include: { receiver: true }` because:
 * - it makes the returned payload smaller,
 * - it avoids exposing unnecessary user fields,
 * - and it documents clearly which fields the client is allowed to use.
 */

/**
 * Default fields returned from the `FriendRequest` model itself.
 *
 * These are scalar fields that belong directly to the friend request row.
 * They do not include relation data.
 */
const DEFAULT_FRIEND_REQUEST_SELECT = {
  id: true,
  createdAt: true,
} as const;

/**
 * Default public fields returned from the related `User` model.
 *
 * In the "sent requests" view, this is the user on the `receiver` side of the
 * friend request relation.
 */
const DEFAULT_USER_SELECT = {
  id: true,
  username: true,
  email: true,
} as const;

/**
 * Handles `GET /api/friend-requests/sent`.
 *
 * Authentication is cookie/session-based, so the client does not need to send a
 * user id in the query. We derive the acting user from the authenticated session.
 *
 * Response shape example:
 * `[{ id, createdAt, receiver: { id, username, email } }, ...]`
 *
 * @param req Incoming request object. It is currently unused because all filtering
 * is based on the authenticated user from the session.
 * @returns Sent friend requests with a minimal public projection of the receiver user.
 */
export async function GET(req: Request) {
  const loggedInUser = await getAuthenticatedUser();

  if (!loggedInUser) {
    return NextResponse.json({ error: "Unauthorized user" }, { status: 401 });
  }

  try {
    const friends = await prisma.friendRequest.findMany({
      where: {
        // Only return requests created by the current user.
        requesterId: loggedInUser.id,
      },
      select: {
        ...DEFAULT_FRIEND_REQUEST_SELECT,
        receiver: {
          // Relation fields must be requested explicitly in Prisma.
          // This nested `select` asks Prisma to follow the `receiver` relation
          // and return only the public fields needed by the client.
          select: {
            ...DEFAULT_USER_SELECT,
          },
        },
      },
      // Newest requests first is usually the most useful order for the UI.
      orderBy: { createdAt: "desc" },
    });

    const total = friends.length;

    return NextResponse.json({ friendRequestsSent: friends, total });

  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch sent friend requests" }, { status: 500 });
  }
}
