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
  // check if the users are not already friends, if they are return 409 with error message
  // check if users are not the same, if they are return 400 with error message
  // check if users exist, if not return 404 with error message
  // checkif there is already a pending friend request from the receiver to the requester, if there is, accept the friend request and return 200 with the friendship, this means that if user A sends a friend request to user B, and then user B sends a friend request to user A, they should become friends immediately without having to wait for user A to accept the friend request from user B

  try {
    const friendship = await prisma.friendship.create({
      data: {
        userIdA: body.requesterId,
        userIdB: body.receiverId,
      },
    });
    return NextResponse.json(friendship, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create friendship" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json({ error: "Missing userId query parameter" }, { status: 400 });
  }
  
  try {
    const friends = await prisma.friendship.findMany({
      where: {
        OR: [{ userIdA: userId }, { userIdB: userId }],
      },
      include: {
        userA: true,
        userB: true,
      },
    });
    return NextResponse.json(friends);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch friends" }, { status: 500 });
  }

}
