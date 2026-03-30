/**
 * Shared client-side filter types for users API helpers and hooks.
 */

/**
 * Customized where-filter type for field selection and filtering.
 * Instead of using the Prisma.UserWhereInput directly, it serves to 
 * (1) reduce complexity of client API options (Prisma.UserWhereInput allows a huge query language) and
 * (2) avoid exposing Prisma types to the client API surface.
 * 
 * These are the only kinds of filters the client API supports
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
  createdAt: string;
};

export type SentFriendRequestsData = {
  friendRequestsSent: SentFriendRequestRow[];
  total: number;
};

export type FriendshipRow = {
  friendshipIdA: string;
  friendshipIdB: string;
  friendIdA: string;
  friendIdB: string;
  friendUsername: string;
  friendEmail: string;
  createdAt: string;
};

export type FriendshipsData = {
  friendships: FriendshipRow[];
  total: number;
};