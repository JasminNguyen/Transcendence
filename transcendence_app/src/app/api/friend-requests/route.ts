import { getAuthenticatedUser } from "@/lib/authCookie";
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

export async function POST(req: Request) {
  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = CreateFriendRequestBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const userId = loggedInUser.id;
  const friendId = parsed.data.idFriend;

  if (friendId === userId) {
    return NextResponse.json(
      { error: "You cannot send a friend request to yourself" },
      { status: 400 }
    );
  }

  // TODO:Validate required fields.
  // check if fields are non-empty strings, if not return 400 with error message
  // check if user ids are valid IDs, if not return 400 with error message
  // check if users are not the same, if they are return 400 with error message
  // check if the users are not already friends, if they are return 409 with error message
  // check if users exist, if not return 404 with error message
  // check if there is already a pending friend request from the requester to the receiver, if there is return 409 with error message
  // check if there is already a pending friend request from the receiver to the requester, if there is, accept the friend request and return 200 with the friendship, this means that if user A sends a friend request to user B, and then user B sends a friend request to user A, they should become friends immediately without having to wait for user A to accept the friend request from user B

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
