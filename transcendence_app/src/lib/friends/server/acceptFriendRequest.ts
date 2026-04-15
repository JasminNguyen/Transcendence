/**
 * Server-side transaction helper for persisting an accepted friendship.
 *
 * This module contains the database writes that create the mirrored
 * `Friendship` rows for this project and remove any matching open
 * `FriendRequest` rows. Higher-level checks such as authentication,
 * authorization, and whether a request should be accepted are expected to
 * happen in the calling route or service before this helper is used.
 */
import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Input required to persist one accepted friendship.
 *
 * In this project, `requesterId` is the user who originally sent the request
 * and `receiverId` is the user who accepts it after validation has already
 * happened in the caller.
 */
export type AcceptFriendRequestInput = {
  requesterId: string;
  receiverId: string;
};

/**
 * Result returned after the friendship rows were created successfully.
 *
 * Both rows are returned because this project stores friendships as mirrored
 * records, one in each direction.
 */
export type AcceptFriendRequestResult = {
  friendships: [
    {
      id: string;
      userIdA: string;
      userIdB: string;
      createdAt: Date;
    },
    {
      id: string;
      userIdA: string;
      userIdB: string;
      createdAt: Date;
    },
  ];
};

/**
 * Persists an accepted friendship inside one database transaction.
 *
 * The caller is responsible for deciding whether the friendship creation is
 * valid. This helper only performs the database work by creating both mirrored
 * friendship rows and deleting any matching open friend-request rows in either
 * direction. Doing all four writes together is important because the database
 * should never end up in a half-finished state where only one friendship row
 * exists or a resolved request is still open.
 *
 * @param input IDs of the original requester and the accepting receiver.
 * @returns The two created friendship rows.
 */
export default async function acceptFriendRequest(
  input: AcceptFriendRequestInput
): Promise<AcceptFriendRequestResult> {
  const [requesterFriendship, receiverFriendship] = await prisma.$transaction([
    prisma.friendship.create({
      data: {
        userIdA: input.requesterId,
        userIdB: input.receiverId,
      },
    }),
    prisma.friendship.create({
      data: {
        userIdA: input.receiverId,
        userIdB: input.requesterId,
      },
    }),
    prisma.friendRequest.deleteMany({
      where: {
        requesterId: input.requesterId,
        receiverId: input.receiverId,
      },
    }),
    prisma.friendRequest.deleteMany({
      where: {
        requesterId: input.receiverId,
        receiverId: input.requesterId,
      },
    }),
  ]);

  return {
    friendships: [requesterFriendship, receiverFriendship],
  };
}
