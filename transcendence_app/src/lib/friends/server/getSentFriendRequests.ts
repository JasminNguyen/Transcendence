import "server-only";

import { prisma } from "@/lib/prisma";
import type { SentFriendRequestRow, SentFriendRequestsData } from "@/lib/friends/types";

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
 * Public fields selected from the related receiver user.
 * We only load the fields the UI really needs.
 */
const DEFAULT_RECEIVER_SELECT = {
    id: true,
    username: true,
    email: true,
} as const;

/**
 * Converts one Prisma result row into the flatter UI-friendly shape.
 *
 * This keeps the page/component code simpler because it does not need to
 * know about nested `receiver` relation objects.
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
 * Loads all open friend requests sent by the currently logged-in user.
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
 * @returns Outgoing friend requests in a UI-friendly shape plus a total count.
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