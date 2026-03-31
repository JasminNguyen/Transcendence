import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  let body: any;
  // Safely parse JSON from the request.
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  // TODO:Validate required fields.
  // check if fields are non-empty strings, if not return 400 with error message
  // check if user ids are valid uuids, if not return 400 with error message
  // check if users are not the same, if they are return 400 with error message
  // check if the users are not already friends, if they are return 409 with error message
  // check if users exist, if not return 404 with error message
  // check if there is already a pending friend request from the requester to the receiver, if there is return 409 with error message
  // check if there is already a pending friend request from the receiver to the requester, if there is, accept the friend request and return 200 with the friendship, this means that if user A sends a friend request to user B, and then user B sends a friend request to user A, they should become friends immediately without having to wait for user A to accept the friend request from user B

  try {
    const friendRequest = await prisma.friendRequest.create({
      data: {
        requesterId: body.idUser,
        receiverId: body.idFriend,
      },
    });
    return NextResponse.json(friendRequest, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create friend request" }, { status: 500 });
  }
}

export async function REMOVE(req: Request) {
  let body: any;
  // Safely parse JSON from the request.
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  try {
    await prisma.friendRequest.delete({
      where: {
        requesterId_receiverId: {
          requesterId: body.idUser,
          receiverId: body.idFriend,
        },
      },
    });
    return NextResponse.json({ message: "Friend request cancelled successfully" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to cancel friend request" }, { status: 500 });
  }
}
