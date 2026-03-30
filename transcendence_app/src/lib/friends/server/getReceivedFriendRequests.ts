/**
 * Server-side loader for open friend requests received by the logged-in user.
 *
 * This module queries pending friend requests from Prisma and maps them into
 * a flat structure that is easier for the UI to render.
 */
import "server-only";

import { prisma } from "@/lib/prisma";
import type { ReceivedFriendRequestRow, ReceivedFriendRequestsData } from "@/lib/friends/types";

/**
 * Scalar fields selected directly from the FriendRequest row.
 *
 * These values belong to the request itself, not to the related requester
 * user. The small select keeps the query focused and easy to understand.
 */
const DEFAULT_FRIEND_REQUEST_SELECT = {
    id: true,
    createdAt: true,
} as const;

/**
 * Public fields selected from the related requester user.
 *
 * The requester is the user who sent the open friend request, so these are
 * the user fields the UI needs to display that person.
 */
const DEFAULT_REQUESTER_SELECT = {
    id: true,
    username: true,
    email: true,
} as const;

/**
 * Converts one nested Prisma request result into a flat UI row.
 *
 * This helper removes the nested `requester` relation shape from the Prisma
 * result so the rendering layer can work with a simpler data object.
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
 * Loads all open friend requests where the logged-in user is the receiver.
 *
 * Because this runs on the server, the page can await the data during
 * rendering and pass a ready-to-use result down to the client UI.
 *
 * @param loggedInUserId ID of the already authenticated user.
 * @returns Flat incoming request rows plus the total number of requests.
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
