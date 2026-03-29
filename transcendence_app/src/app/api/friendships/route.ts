// import { getAuthenticatedUser } from "@/lib/authCookie";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Prisma } from "../../../../prisma/generated";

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
const ALLOWED_FRIENDSHIP_WHERE_FIELDS = new Set([
  "id",
  "userIdA",
  "userIdB",
]);

/**
 * Allowlist for fields accepted in the `selectedFields` query parameter.
 * a set is more efficient for lookups than an array, especially as the list grows.
 */
const ALLOWED_USER_SELECT_FIELDS = new Set([
  "id",
  "name",
  "email",
  "username",
  "createdAt",
  "updatedAt",
  "dateOfBirth",
  "country",
  "city",
]);

/**
 * Allowlist for fields accepted in `where_*` query parameters.
 */
const ALLOWED_WHERE_FIELDS = new Set(["id", "name", "email", "username", "country", "city"]);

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
  // const loggedInUser = await getAuthenticatedUser();

  let where = undefined;
  if (userId) {
    where = {
      OR: [{ userIdA: userId }, { userIdB: userId }],
    };
  }
  
  try {
    const friends = await prisma.friendship.findMany({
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
    return NextResponse.json({ friends, total });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch friends" }, { status: 500 });
  }

}
