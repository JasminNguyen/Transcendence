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

/**
 * One row shown in the "Incoming Friend Requests" table.
 *
 * This is a UI-friendly shape:
 * - flat
 * - serializable
 * - safe to share between server and client
 */
export type ReceivedFriendRequestRow = {
  friendRequestId: string;
  requesterId: string;
  requesterUsername: string;
  requesterEmail: string;
  createdAt: string;
};

/**
 * Data returned for the incoming friend requests section.
 */
export type ReceivedFriendRequestsData = {
  friendRequestsReceived: ReceivedFriendRequestRow[];
  total: number;
};