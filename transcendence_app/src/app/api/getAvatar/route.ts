import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { parseSafeAvatarStorageKey } from "@/lib/sanatizeAvatarStorageKey";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { RequestValidationError } from "@/lib/requestValidation";

/**
 * brief - API route to retrieve the authenticated user's avatar image. It checks for user authentication, fetches the avatar metadata from the database, and serves the avatar file if it exists. If the user is not authenticated or if the avatar is not found, it returns appropriate error responses.
 * @returns - A NextResponse containing the avatar image or an error message with the corresponding HTTP status code.
 */
export async function GET() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const avatar = await prisma.asset.findUnique({
    where: { userAvatarId: user.id },
    select: {
      storageKey: true,
      mimeType: true,
    },
  });

  if (!avatar) {
    return NextResponse.json({ error: "Avatar not found" }, { status: 404 });
  }

  try {
    const storageKey = parseSafeAvatarStorageKey(avatar.storageKey);

    if (storageKey === null) {
      return NextResponse.json({ error: "Avatar not found" }, { status: 404 });
    }

    const filePath = path.join(process.cwd(), "private", "uploads", "avatars", storageKey);
    const fileBuffer = await readFile(filePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": avatar.mimeType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof RequestValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Avatar file not found on disk" }, { status: 404 });
  }
}
