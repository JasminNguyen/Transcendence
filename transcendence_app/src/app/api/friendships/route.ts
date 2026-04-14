/**
 * API route for creating and listing accepted friendships.
 *
 * This file contains:
 * - a `DELETE` handler for removing an existing friendship between two users
 * - a `POST` handler for accepting a friend request and creating the mirrored
 *   friendship rows required by this project
 * - a `GET` handler for loading friendship rows with optional field selection
 */

import { Prisma } from "@prisma/client";
import acceptFriendRequest from "@/lib/friends/server/acceptFriendRequest";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { z } from "zod";

/**
 * Zod schema for validating the request body when deleting a friendship.
 * It is like a runtime description of what an object is supposed to look like,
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
 * It is like a runtime description of what an object is supposed to look like,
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
 * - parses and validates the JSON request body with Zod
 * - returns `400` when the body is missing/invalid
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
 * @param req Incoming HTTP request containing `userId` and `friendId` in the JSON body.
 * @returns A JSON response indicating success or failure of the friendship deletion.
 */
export async function DELETE(req: Request) {
  const parsed = DeleteFriendshipBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const body = parsed.data;

  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser || body.userId !== loggedInUser.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (body.userId === body.friendId) {
    return NextResponse.json({ error: "User cannot be friends with themselves" }, { status: 400 });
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
 * Persists a friendship after the route-level checks have passed.
 *
 * Current behavior:
 * - parses and validates the JSON request body with Zod
 * - returns `400` when the body is missing or invalid
 * - validates that `requesterId` and `receiverId` are non-empty strings
 * - verifies that the logged-in user matches `receiverId`
 * - prevents a user from creating a friendship with themselves
 * - verifies that there is an open friend request between the two users
 * - delegates the database transaction to the shared server helper
 * - returns `409` when the friendship already exists
 *
 * This route is the correct place for higher-level validation, such as checking
 * whether the friend request exists and whether the current user is allowed to
 * accept it. The shared helper only performs the database transaction.
 *
 * TODO:
 * - validate the ID format more strictly if the project requires it
 * - verify that both referenced users exist and return `404` when they do not
 *
 * @param req Incoming HTTP request containing `requesterId` and `receiverId`.
 * `receiverId` must be the logged-in user who accepts the friendship.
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

  // if (
  // typeof body.requesterId !== "string" ||
  // body.requesterId.length === 0 ||
  // typeof body.receiverId !== "string" ||
  // body.receiverId.length === 0
  // ) {
  // return NextResponse.json({ error: "requesterId and receiverId are required" }, { status: 400 });
  // }

  const loggedInUser = await getAuthenticatedUser();
  if (!loggedInUser || body.receiverId !== loggedInUser.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (body.requesterId === body.receiverId) {
    return NextResponse.json(
      { error: "A user cannot become friends with themselves" },
      { status: 400 }
    );
  }

  const openFriendRequest = await prisma.friendRequest.findFirst({
    where: {
      OR: [
        {
          requesterId: body.requesterId,
          receiverId: body.receiverId,
        },
        {
          requesterId: body.receiverId,
          receiverId: body.requesterId,
        },
      ],
    },
  });
  if (!openFriendRequest) {
    return NextResponse.json({ error: "No open friend request found" }, { status: 404 });
  }

  try {
    const result = await acceptFriendRequest({
      requesterId: body.requesterId,
      receiverId: body.receiverId,
    });

    return NextResponse.json(
      {
        friendships: result.friendships,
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
 * Falls back to the default friendship fields when no valid fields are requested.
 *
 * @param selectedFieldsParam Raw query value from `selectedFields`.
 * @returns A Prisma `select` object used by `prisma.friendship.findMany`.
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
