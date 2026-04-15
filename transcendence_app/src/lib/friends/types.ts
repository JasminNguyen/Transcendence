/**
 * Shared data shapes for friend-related loaders and UI consumers.
 */

/**
 * Minimal text-filter condition used by friend-related client helpers.
 *
 * Kept intentionally small so the client surface stays stable and does not
 * depend on Prisma-specific input types.
 */
export type FriendWhereCondition =
  | string
  | {
      equals?: string;
      contains?: string;
    };

export type ReceivedFriendRequestRow = {
  friendRequestId: string;
  requesterId: string;
  requesterUsername: string;
  requesterEmail: string;
  requesterCountry: string | null;
  createdAt: string;
};

export type ReceivedFriendRequestsData = {
  friendRequestsReceived: ReceivedFriendRequestRow[];
  total: number;
};

export type SentFriendRequestRow = {
  friendRequestId: string;
  receiverId: string;
  receiverUsername: string;
  receiverEmail: string;
  receiverCountry: string | null;
  createdAt: string;
};

export type SentFriendRequestsData = {
  friendRequestsSent: SentFriendRequestRow[];
  total: number;
};

export type FriendshipRow = {
  friendshipId: string;
  friendId: string;
  friendUsername: string;
  friendEmail: string;
  friendCountry: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  isOnline: boolean;
};

export type FriendshipsData = {
  friendships: FriendshipRow[];
  total: number;
};
