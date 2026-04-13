/**
 * API route for creating and listing accepted friendships.
 *
 * This file contains:
 * - a `DELETE` handler for removing an existing friendship between two users
 * - a `POST` handler for accepting a friend request and creating the mirrored
 *   friendship rows required by this project
 * - a `GET` handler for loading friendship rows with optional field selection
 */
// import { getAuthenticatedUser } from "@/lib/authCookie";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { z } from "zod";

/**
 * Zod schema for validating the request body when deleting a friendship.
 * It is like a runtime description if what an object is supposed to look like, 
 * and can be used to check if the incoming data matches that shape.
 * Expected is an object with two string properties: `userId` and `friendId`, 
 * whitespace is trimmed and they must be non-empty.
 */
const DeleteFriendshipBody = z.object({
  userId: z.string().trim().min(1),
  friendId: z.string().trim().min(1),
});

/**
 * Zod schema for validating the request body when creating a friendship.
 * It is like a runtime description if what an object is supposed to look like, 
 * and can be used to check if the incoming data matches that shape.
 * Expected is an object with two string properties: `requesterId` and `receiverId`, 
 * whitespace is trimmed and they must be non-empty.
 */
const CreateFriendshipBody = z.object({
  requesterId: z.string().trim().min(1),
  receiverId: z.string().trim().min(1),
});

/**
 * Deletes a friendship between two users.
 * 
 * Current behavior:
 * - parses the JSON request body
 * - validates that `userId` and `friendId` are non-empty strings
 * - prevents a user from deleting a friendship with themselves
 * - deletes both friendship directions in one transaction
 * - returns `200` when the friendship was deleted successfully, even if no matching friendship was found
 * - returns `401` when the logged-in user does not match `userId`
 * 
 * TODO:
 * - validate the ID format more strictly if the project requires it
 * - verify that both referenced users exist and return `404` when they do not
 * - verify that the friendship exists before deleting it and return a more specific error when no matching friendship is found
 * 
 * @param req Incoming HTTP request containing userId (`userId`) and friendId (`friendId`) in the JSON body.
 * @returns A JSON response indicating success or failure of the friendship deletion.
 */
export async function DELETE(req: Request) {
  // let body: any;
  // try {
    // body = await req.json();
  // } catch {
    // return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  // }
  const parsed = DeleteFriendshipBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const body = parsed.data;

  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser || body.userId !== loggedInUser.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // if (
    // typeof body.userId !== "string" ||
    // body.userId.length === 0 ||
    // typeof body.friendId !== "string" ||
    // body.friendId.length === 0
  // ) {
    // return NextResponse.json({ error: "userIdA and userIdB are required" }, { status: 400 });
  // }

  if (body.userId === body.friendId) {
    return NextResponse.json(
      { error: "User cannot be friends with themselves" },
      { status: 400 }
    );
  }

  try {
    await prisma.$transaction([
      prisma.friendship.deleteMany({
        where: {
          OR: [
            { userIdA: body.userId, userIdB: body.friendId },
            { userIdA: body.friendId, userIdB: body.userId },
          ],
        },
      }),
    ]);

    return NextResponse.json({ message: "Friendship deleted successfully" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete friendship" }, { status: 500 });
  }

}

/**
 * Accepts a friend request by creating the mirrored friendship rows.
 *
 * Current behavior:
 * - parses the JSON request body
 * - validates that `requesterId` and `receiverId` are non-empty strings
 * - prevents a user from creating a friendship with themselves
 * - creates both friendship directions in one transaction
 * - removes the open friend request in the same transaction
 * - returns `409` when the friendship already exists
 *
 * TODO:
 * - validate the ID format more strictly if the project requires it
 * - verify that both referenced users exist and return `404` when they do not
 * - verify that the open friend request exists before accepting it and return
 *   a more specific error when no matching request is found
 *
 * @param req Incoming HTTP request containing `requesterId` and `receiverId`(userId that is accepting the request).
 * @returns A JSON response with the created friendship rows or an error.
 */
export async function POST(req: Request) {
  const parsed = CreateFriendshipBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const body = parsed.data;

  // let body: any;
  // try {
    // body = await req.json();
  // } catch {
    // return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  // }

  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser || body.receiverId !== loggedInUser.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // if (
    // typeof body.requesterId !== "string" ||
    // body.requesterId.length === 0 ||
    // typeof body.receiverId !== "string" ||
    // body.receiverId.length === 0
  // ) {
    // return NextResponse.json({ error: "requesterId and receiverId are required" }, { status: 400 });
  // }

  if (body.requesterId === body.receiverId) {
    return NextResponse.json(
      { error: "A user cannot become friends with themselves" },
      { status: 400 }
    );
  }

  try {
    const [requesterFriendship, receiverFriendship, deleteRequests] = await prisma.$transaction([
      prisma.friendship.create({
        data: {
          userIdA: body.requesterId,
          userIdB: body.receiverId,
        },
      }),
      prisma.friendship.create({
        data: {
          userIdA: body.receiverId,
          userIdB: body.requesterId,
        },
      }),
      prisma.friendRequest.deleteMany({
        where: {
          requesterId: body.requesterId,
          receiverId: body.receiverId,
        },
      }),
    ]);
    // Intentionally ignore the deleteMany result; friendship creation is the primary outcome.
    void deleteRequests;

    return NextResponse.json(
      {
        friendships: [requesterFriendship, receiverFriendship],
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2002") {
        return NextResponse.json({ error: "Friendship already exists" }, { status: 409 });
      }
    }
    return NextResponse.json({ error: "Failed to create friendship" }, { status: 500 });
  }
}

/**
 * Default fields returned when the client does not request specific fields.
 */
const DEFAULT_FRIENDSHIP_SELECT = {
  id: true,
  userIdA: true,
  userIdB: true,
  createdAt: true,
} as const;

/**
 * Allowlist for fields accepted in the `selectedFields` query parameter.
 * a set is more efficient for lookups than an array, especially as the list grows.
 */
const ALLOWED_FRIENDSHIP_SELECT_FIELDS = new Set([
  "id",
  "userIdA",
  "userIdB",
  "createdAt",
  "updatedAt",
]);

/**
 * Allowlist for fields accepted in the `selectedFields` query parameter.
 * a set is more efficient for lookups than an array, especially as the list grows.
 */
// const ALLOWED_FRIENDSHIP_WHERE_FIELDS = new Set(["id", "userIdA", "userIdB"]);

/**
 * Allowlist for fields accepted in the `selectedFields` query parameter.
 * a set is more efficient for lookups than an array, especially as the list grows.
 */
// const ALLOWED_USER_SELECT_FIELDS = new Set([
// "id",
// "name",
// "email",
// "username",
// "createdAt",
// "updatedAt",
// "dateOfBirth",
// "country",
// "city",
// ]);

/**
 * Allowlist for fields accepted in `where_*` query parameters.
 */
// const ALLOWED_WHERE_FIELDS = new Set(["id", "name", "email", "username", "country", "city"]);

/**
 * Builds a safe Prisma select object from the selectedFields query parameter.
 * Falls back to the default public user fields when no valid fields are requested.
 *
 * @param selectedFieldsParam Raw query value from `selectedFields`.
 * @returns A Prisma `select` object used by `prisma.user.findMany`.
 */
export function buildFriendshipSelect(selectedFieldsParam: string | null): Prisma.FriendshipSelect {
  if (!selectedFieldsParam) {
    return DEFAULT_FRIENDSHIP_SELECT;
  }

  const fields = selectedFieldsParam
    .split(",")
    .map((field) => field.trim())
    .filter((field) => field.length > 0 && ALLOWED_FRIENDSHIP_SELECT_FIELDS.has(field));

  if (fields.length === 0) {
    return DEFAULT_FRIENDSHIP_SELECT;
  }

  return Object.fromEntries(fields.map((field) => [field, true])) as Prisma.FriendshipSelect;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const select = buildFriendshipSelect(searchParams.get("selectedFields"));
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json({ error: "Missing userId query parameter" }, { status: 400 });
  }
  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser || loggedInUser.id !== userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let where = undefined;
  if (userId) {
    where = {
      OR: [{ userIdA: userId }, { userIdB: userId }],
    };
  }

  try {
    const friendships = await prisma.friendship.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select,
      // where: {
      // OR: [{ userIdA: userId }, { userIdB: userId }],
      // },
      // include: {
      // userA: true,
      // userB: true,
      // },
    });
    const total = await prisma.friendship.count({ where });
    return NextResponse.json({ friendships, total });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch friendships" }, { status: 500 });
  }
}
