import "server-only";

import { prisma } from "@/lib/prisma";
import type { ReceivedFriendRequestRow, ReceivedFriendRequestsData } from "@/lib/friends/types";

/**
 * Fields selected from the FriendRequest model itself.
 * These are scalar fields that belong directly to the request row.
 * We only load the fields the UI really needs.
 */
const DEFAULT_FRIEND_REQUEST_SELECT = {
    id: true,
    createdAt: true,
} as const;

/**
 * Public fields selected from the related requester user.
 * We only load the fields the UI really needs.
 */
const DEFAULT_REQUESTER_SELECT = {
    id: true,
    username: true,
    email: true,
} as const;

/**
 * Converts one Prisma result row into the flatter UI-friendly shape.
 *
 * This keeps the page/component code simpler because it does not need to
 * know about nested `requester` relation objects.
 */
function mapFriendRequestReceivedToRow(request: {
    id: string;
    createdAt: Date;
    requester: {
        id: string;
        username: string;
        email: string;
    };
}): ReceivedFriendRequestRow {
    return {
        friendRequestId: request.id,
        requesterId: request.requester.id,
        requesterUsername: request.requester.username,
        requesterEmail: request.requester.email,
        createdAt: request.createdAt.toISOString(),
    };
}

/**
 * Loads all open friend requests received by the currently logged-in user.
 *
 * This is a server-side data function, not a React hook:
 * - no useState
 * - no useEffect
 * - no client-side loading lifecycle
 *
 * The page can await this function during server rendering and pass the
 * result down to the client component as props.
 *
 * @param loggedInUserId ID of the already authenticated user.
 * @returns Incoming friend requests in a UI-friendly shape plus a total count.
 */
export default async function getFriendRequestReceived(
    loggedInUserId: string
): Promise<ReceivedFriendRequestsData> {
    try {
        const requests = await prisma.friendRequest.findMany({
            where: {
                receiverId: loggedInUserId,
            },
            select: {
                ...DEFAULT_FRIEND_REQUEST_SELECT,
                requester: {
                    select: {
                        ...DEFAULT_REQUESTER_SELECT,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        return {
            friendRequestsReceived: requests.map(mapFriendRequestReceivedToRow),
            total: requests.length,
        };
    } catch (error) {
        throw new Error("Failed to load incoming friend requests");
    }
}
