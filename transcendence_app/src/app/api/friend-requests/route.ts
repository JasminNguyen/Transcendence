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

const DeleteFriendRequestBody = z.object({
  requesterId: z.string().trim().min(1),
  receiverId: z.string().trim().min(1),
});

export async function DELETE(req: Request) {
  const parsed = DeleteFriendRequestBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser || (loggedInUser.id !== parsed.data.receiverId && loggedInUser.id !== parsed.data.requesterId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requesterId = parsed.data.requesterId;
  const receiverId = parsed.data.receiverId;

  try {
    await prisma.friendRequest.delete({
      where: {
        requesterId_receiverId: {
          requesterId,
          receiverId,
        },
      },
    });
    return NextResponse.json({ message: "Friend request declined/canceled successfully" }, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2025") {
        return NextResponse.json({ error: "Friend request not found" }, { status: 404 });
      }
    }
    return NextResponse.json({ error: "Failed to decline/cancel friend request" }, { status: 500 });
  }
}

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

  // check if user ids are valid IDs, if not return 400 with error message (not necessary as users are checked directly)
  // check if users exist, if not return 404 with error message
  const checkFriend = await prisma.user.findUnique({
    where: { id: friendId },
  });
  if (!checkFriend) {
    return NextResponse.json({ error: "There is no friend with this id." }, { status: 404 });
  }

  // Exclude already accepted friendships.
  // check if the users are not already friends, if they are return 409 with error message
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

  // check if there is already a pending friend request from the requester to the receiver, if there is return 409 with error message
  // not necessary as it gets checked by last try and error check for P2002 (as requester and receiver Id have to be unique)
  const friendRequestExists = await prisma.friendRequest.count({
    where: { AND: [{ requesterId: userId }, { receiverId: friendId }] },
  });
  if (friendRequestExists) {
    return NextResponse.json(
      { error: "You have already requsted a friendship with " + checkFriend.name + " before." },
      { status: 409 }
    );
  }

  // check if there is already a pending friend request from the receiver to the requester,
  // if there is, accept the friend request and return 200 with the friendship,
  // this means that if user A sends a friend request to user B,
  // and then user B sends a friend request to user A,
  // they should become friends immediately without having to wait for user A to accept the friend request from user B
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
