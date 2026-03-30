/**
 * Server-side loader for open friend requests sent by the logged-in user.
 *
 * This module queries pending outgoing friend requests from Prisma and maps
 * them into a flatter structure that the UI can render directly.
 */
import "server-only";

import { prisma } from "@/lib/prisma";
import type { SentFriendRequestRow, SentFriendRequestsData } from "@/lib/friends/types";

/**
 * Scalar fields selected directly from the FriendRequest row.
 *
 * These values belong to the request itself, not to the related receiver
 * user. The small select keeps the query focused and easier to follow.
 */
const DEFAULT_FRIEND_REQUEST_SELECT = {
    id: true,
    createdAt: true,
} as const;

/**
 * Public fields selected from the related receiver user.
 *
 * The receiver is the user who got the open friend request, so these are the
 * user fields needed by the UI for display.
 */
const DEFAULT_RECEIVER_SELECT = {
    id: true,
    username: true,
    email: true,
} as const;

/**
 * Converts one nested Prisma request result into a flat UI row.
 *
 * This helper removes the nested `receiver` relation shape from the Prisma
 * result so the rendering layer can work with a simpler data object.
 */
function mapFriendRequestSentToRow(request: {
    id: string;
    createdAt: Date;
    receiver: {
        id: string;
        username: string;
        email: string;
    };
}): SentFriendRequestRow {
    return {
        friendRequestId: request.id,
        receiverId: request.receiver.id,
        receiverUsername: request.receiver.username,
        receiverEmail: request.receiver.email,
        createdAt: request.createdAt.toISOString(),
    };
}

/**
 * Loads all open friend requests where the logged-in user is the requester.
 *
 * Because this function runs on the server, the page can await the data
 * during rendering and pass a ready-to-use result to the client UI.
 *
 * @param loggedInUserId ID of the already authenticated user.
 * @returns Flat outgoing request rows plus the total number of requests.
 */
export default async function getFriendRequestSent(
    loggedInUserId: string
): Promise<SentFriendRequestsData> {
    try {
        const requests = await prisma.friendRequest.findMany({
            where: {
                requesterId: loggedInUserId,
            },
            select: {
                ...DEFAULT_FRIEND_REQUEST_SELECT,
                receiver: {
                    select: {
                        ...DEFAULT_RECEIVER_SELECT,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        return {
            friendRequestsSent: requests.map(mapFriendRequestSentToRow),
            total: requests.length,
        };
    } catch (error) {
        throw new Error("Failed to load outgoing friend requests");
    }
}
