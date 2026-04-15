/**
 * API route for creating and deleting friend requests.
 *
 * This file contains:
 * - a `POST` handler for creating a new friend request
 * - a `DELETE` handler for declining or canceling an existing friend request
 * - logic for auto-accepting a reverse pending request
 */

import { getAuthenticatedUser } from "@/lib/authCookie";
import acceptFriendRequest from "@/lib/friends/server/acceptFriendRequest";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

/**
 * Zod schema for validating the request body when creating a friend request.
 * It is like a runtime description of what an object is supposed to look like,
 * and can be used to check if the incoming data matches that shape.
 * Expected is an object with a string 'idFriend' property, which is the ID of the user to send a friend request to.
 * Whitespace is trimmed and the value must be non-empty.
 */
const CreateFriendRequestBody = z.object({
  idFriend: z.string().trim().min(1),
});

/**
 * Zod schema for validating the request body when deleting a friend request.
 * It is like a runtime description of what an object is supposed to look like,
 * and can be used to check if the incoming data matches that shape.
 * Expected is an object with two string properties: `requesterId` and `receiverId`,
 * whitespace is trimmed and both must be non-empty.
 */
const DeleteFriendRequestBody = z.object({
  requesterId: z.string().trim().min(1),
  receiverId: z.string().trim().min(1),
});

/**
 * Declines or cancels an existing friend request.
 *
 * Current behavior:
 * - parses and validates the JSON request body with Zod
 * - returns `400` when the body is missing or invalid
 * - verifies that the logged-in user is either requester or receiver
 * - prevents self-targeted delete payloads (`requesterId === receiverId`)
 * - deletes the friend request in either direction (order-agnostic)
 * - returns `200` even when no matching friend request exists (idempotent)
 * - returns a contextual success message and `deletedCount`
 *
 * TODO:
 * - validate the ID format more strictly if the project requires it
 * - verify that both referenced users still exist and return a more specific error when needed
 *
 * @param req Incoming HTTP request containing `requesterId` and `receiverId`.
 * @returns A JSON response indicating success, with `message` and `deletedCount`.
 */
export async function DELETE(req: Request) {
  const parsed = DeleteFriendRequestBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const loggedInUser = await getAuthenticatedUser();
  if (
    !loggedInUser ||
    (loggedInUser.id !== parsed.data.receiverId && loggedInUser.id !== parsed.data.requesterId)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requesterId = parsed.data.requesterId;
  const receiverId = parsed.data.receiverId;

  if (requesterId === receiverId) {
    return NextResponse.json(
      { error: "You cannot cancel a friend request to yourself" },
      { status: 400 }
    );
  }

  try {
    const deleteResult = await prisma.friendRequest.deleteMany({
      where: {
        OR: [
          {
            requesterId,
            receiverId,
          },
          {
            requesterId: receiverId,
            receiverId: requesterId,
          },
        ],
      },
    });

    const message =
      deleteResult.count > 0
        ? "Friend request declined/canceled successfully"
        : "No matching friend request found; nothing to delete";

    return NextResponse.json(
      {
        message,
        deletedCount: deleteResult.count,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    return NextResponse.json({ error: "Failed to decline/cancel friend request" }, { status: 500 });
  }
}

/**
 * Creates a friend request after route-level checks have passed.
 *
 * Current behavior:
 * - parses and validates the JSON request body with Zod
 * - returns `400` when the body is missing or invalid
 * - requires an authenticated user (`401` if missing)
 * - prevents sending a friend request to yourself
 * - verifies that the target user exists (`404` if not)
 * - returns `409` when users are already friends
 * - returns `409` when the same pending request already exists
 * - auto-accepts friendship if a reverse pending request already exists
 * - creates a new friend request otherwise
 *
 * TODO:
 * - validate the ID format more strictly if the project requires it
 * - normalize/centralize message strings used for client-facing errors
 *
 * @param req Incoming HTTP request containing `idFriend`.
 * `idFriend` is the target user to receive the friend request.
 * @returns A JSON response with the created friend request, auto-accept success, or an error.
 */
export async function POST(req: Request) {
  const parsed = CreateFriendRequestBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = loggedInUser.id;
  const friendId = parsed.data.idFriend;

  if (friendId === userId) {
    return NextResponse.json(
      { error: "You cannot send a friend request to yourself" },
      { status: 400 }
    );
  }

  const checkFriend = await prisma.user.findUnique({
    where: { id: friendId },
  });
  if (!checkFriend) {
    return NextResponse.json({ error: "There is no friend with this id." }, { status: 404 });
  }

  const where: Prisma.FriendshipWhereInput = {
    AND: [{ userIdA: userId }, { userIdB: friendId }],
  };

  const alreadyFriends = await prisma.friendship.count({
    where,
  });
  if (alreadyFriends) {
    return NextResponse.json(
      { error: "You are already in friendship with " + checkFriend.name },
      { status: 409 }
    );
  }

  const friendRequestExists = await prisma.friendRequest.count({
    where: { AND: [{ requesterId: userId }, { receiverId: friendId }] },
  });
  if (friendRequestExists) {
    return NextResponse.json(
      { error: "You have already requested a friendship with " + checkFriend.name + " before." },
      { status: 409 }
    );
  }

  const reverseRequest = await prisma.friendRequest.findUnique({
    where: {
      requesterId_receiverId: {
        requesterId: friendId,
        receiverId: userId,
      },
    },
  });
  if (reverseRequest) {
    try {
      await acceptFriendRequest({
        requesterId: friendId,
        receiverId: userId,
      });
      return NextResponse.json(
        { message: "Friend request accepted as there was already a pending one" },
        { status: 200 }
      );
    } catch (error: unknown) {
      return NextResponse.json(
        { error: "Failed to accept the reverse friend request" },
        { status: 500 }
      );
    }
  }

  try {
    const friendRequest = await prisma.friendRequest.create({
      data: {
        requesterId: userId,
        receiverId: friendId,
      },
    });
    return NextResponse.json(friendRequest, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2002") {
        return NextResponse.json({ error: "Friend request already exists" }, { status: 409 });
      }
    }
    return NextResponse.json({ error: "Failed to create friend request" }, { status: 500 });
  }
}
