import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { rm } from "fs/promises";
import path from "node:path";
import { getAuthenticatedUser } from "@/lib/authCookie";
import {
  parseJsonOrThrow,
  parseNullableDateString,
  parseNullableString,
  parseRequiredTrimmedString,
  RequestValidationError,
} from "@/lib/requestValidation";

type UpdatableField =
  | "username"
  | "email"
  | "name"
  | "dateOfBirth"
  | "country"
  | "city"
  | "dietaries"
  | "avatarUrl";

type UpdateProfileBody = {
  field?: unknown;
  value?: unknown;
  sizeBytes?: unknown;
};

/**
 * brief - figures out the MIME type of a file based on its URL extension. This is used to set the correct MIME type when updating the user's avatar URL in the database, which can help with proper handling and display of the avatar image across different clients and browsers.
 * @param url
 * @returns - the inferred MIME type as a string (e.g., "image/png" for .png files, "image/jpeg" for .jpg/.jpeg files, etc.). If the URL does not match any known image extensions, it defaults to "application/octet-stream".
 */
function inferMimeTypeFromUrl(url: string): string {
  const normalizedUrl = url.toLowerCase();

  if (normalizedUrl.endsWith(".png")) {
    return "image/png";
  }
  if (normalizedUrl.endsWith(".jpg") || normalizedUrl.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (normalizedUrl.endsWith(".gif")) {
    return "image/gif";
  }
  if (normalizedUrl.endsWith(".webp")) {
    return "image/webp";
  }

  return "application/octet-stream";
}

/**
 * brief - validates and sanitizes the avatar storage key to ensure it is safe for use in file operations and database storage. It checks that the value is a string, does not contain any path traversal characters (e.g., "/", "\", ".."), and is not empty or just whitespace. This helps prevent security vulnerabilities such as directory traversal attacks when handling avatar file paths.
 * @param value
 * @returns - the validated and sanitized avatar storage key as a string, or null if the input value is null. If the validation fails, it throws a RequestValidationError with an appropriate error message indicating the reason for the failure (e.g., invalid type, presence of path segments, empty value).
 */
function parseSafeAvatarStorageKey(value: unknown): string | null {
  if (value === null) {
    return null;
  }

  const storageKey = parseNullableString(value, "Value must be a string");

  if (storageKey === null) {
    return null;
  }

  if (storageKey.includes("/") || storageKey.includes("\\") || storageKey.includes("..")) {
    throw new RequestValidationError("Avatar file name contains invalid path segments");
  }

  if (storageKey.trim().length === 0) {
    throw new RequestValidationError("Avatar file name must not be empty");
  }

  return storageKey;
}

/**
 * brief - validates the optional sizeBytes field for avatar uploads. It checks that if the value is provided, it must be a non-negative integer. This ensures that the sizeBytes field, which represents the size of the uploaded avatar file in bytes, is valid and can be safely stored in the database without causing issues with data integrity or type mismatches.
 * @param value 
 * @returns 
 */
function parseOptionalSizeBytes(value: unknown): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new RequestValidationError("Avatar sizeBytes must be a non-negative integer");
  }

  return value;
}

// Explicit allow-list of profile fields that can be updated through this route.
// Keeping this centralized prevents accidental updates to sensitive columns.
const updatableFields = new Set<UpdatableField>([
  "username",
  "email",
  "name",
  "dateOfBirth",
  "country",
  "city",
  "dietaries",
  "avatarUrl",
]);

/**
 * PATCH /api/profile
 *
 * Updates exactly one profile field for the authenticated user.
 *
 * Request contract:
 * - JSON body: `{ field, value }`
 * - `field` must be one of the values in `UpdatableField`
 * - `value` is validated and normalized based on the selected `field`
 *
 * Validation strategy:
 * - Parse request JSON with guarded helpers that surface user-friendly errors.
 * - Parse/normalize by field type (required string, nullable string, nullable date).
 * - Reject malformed inputs early with `400` before reaching the database.
 *
 * Error mapping:
 * - `401` when no authenticated user is present
 * - `400` for invalid payloads or validation failures
 * - `409` for unique constraint conflicts (`username`/`email`)
 * - `500` for unexpected failures
 *
 * @param req Incoming HTTP request with JSON body `{ field, value }`.
 * @returns JSON response with updated profile fields or an error payload.
 */
export async function PATCH(req: Request) {
  // Read currently authenticated user from server-side auth context.
  // Route access is restricted to signed-in users.
  const user = await getAuthenticatedUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: UpdateProfileBody;
  try {
    // Strict JSON parsing through shared validation utilities so malformed
    // bodies are handled consistently across API endpoints.
    body = await parseJsonOrThrow<UpdateProfileBody>(req);
  } catch (error) {
    if (error instanceof RequestValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  if (typeof body.field !== "string" || !updatableFields.has(body.field as UpdatableField)) {
    return NextResponse.json({ error: "Invalid field" }, { status: 400 });
  }

  const field = body.field as UpdatableField; // what does this do: it asserts that the "field" property from the request body is of the type "UpdatableField", which is a union type of specific string literals representing the allowed profile fields that can be updated (e.g., "username", "email", "name", etc.). This type assertion allows the code to safely access and update the specified field in the user's profile while ensuring that only valid fields are processed, preventing unintended updates to non-updatable fields or potential security issues.

  //if the field being updated is the avatarUrl, we need to handle it differently by updating the Asset table and linking it to the user's avatar relation. For other fields, we can directly update the User table.
  try {
    if (field === "avatarUrl") {
      const avatarUrl = parseSafeAvatarStorageKey(body.value);
      const avatarSizeBytes = parseOptionalSizeBytes(body.sizeBytes);
      const existingAvatar = await prisma.asset.findUnique({
        where: { userAvatarId: user.id },
        select: {
          id: true,
          url: true,
          storageKey: true,
        },
      });

      if (avatarUrl === null) {
        if (existingAvatar) {
          const safeAvatarStorageKey = parseSafeAvatarStorageKey(existingAvatar.storageKey);

          if (safeAvatarStorageKey === null) {
            throw new RequestValidationError("Avatar storage key must not be null");
          }

          const avatarFilePath = path.join(
            process.cwd(),
            "private",
            "uploads",
            "avatars",
            safeAvatarStorageKey
          );

          await rm(avatarFilePath, { force: true });

          await prisma.asset.delete({
            where: { id: existingAvatar.id },
          });
        }
      } else {
        await prisma.asset.upsert({
          //update the Asset record with the new avatar URL
          where: { userAvatarId: user.id },
          update: {
            kind: "AVATAR",
            storageKey: avatarUrl,
            url: avatarUrl,
            mimeType: inferMimeTypeFromUrl(avatarUrl),
            ...(avatarSizeBytes !== undefined ? { sizeBytes: avatarSizeBytes } : {}),
          },
          create: {
            // If no existing avatar Asset, create a new one and connect it to the user's avatar relation
            kind: "AVATAR",
            storageKey: avatarUrl,
            url: avatarUrl,
            mimeType: inferMimeTypeFromUrl(avatarUrl),
            sizeBytes: avatarSizeBytes ?? 0,
            userAvatar: {
              connect: { id: user.id },
            },
          },
        });

        if (existingAvatar && existingAvatar.storageKey !== avatarUrl) {
          // if there was a previous avatar and its storage key is different from the new one, we should delete the old avatar file from the filesystem to prevent orphaned files and free up storage space.
          const previousAvatarStorageKey = parseSafeAvatarStorageKey(existingAvatar.storageKey);

          if (previousAvatarStorageKey === null) {
            throw new RequestValidationError("Avatar storage key must not be null");
          }

          const previousAvatarFilePath = path.join(
            process.cwd(),
            "private",
            "uploads",
            "avatars",
            previousAvatarStorageKey
          );

          await rm(previousAvatarFilePath, { force: true });
        }
      }

      const updatedUser = await prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          username: true,
          email: true,
          name: true,
          dateOfBirth: true,
          country: true,
          city: true,
          avatar: {
            select: {
              url: true,
            },
          },
        },
      });

      return NextResponse.json(updatedUser, { status: 200 });
    }

    // Build a partial Prisma update payload containing only the selected field.
    // This guarantees one-field updates and avoids unintended side effects.
    const data: {
      username?: string;
      email?: string;
      name?: string;
      dateOfBirth?: Date | null;
      country?: string | null;
      city?: string | null;
    } = {};

    // Dietary preferences are a many-to-many relation; handle them separately.
    if (field === "dietaries") {
      if (!Array.isArray(body.value) || body.value.some((v) => typeof v !== "string")) {
        return NextResponse.json(
          { error: "Value must be an array of dietary names" },
          { status: 400 }
        );
      }

      const names = body.value as string[];
      const uniqueNames = [...new Set(names)];

      // Validate that all requested dietary names exist in the database.
      const existingDietaries = await prisma.dietary.findMany({
        where: { name: { in: uniqueNames } },
        select: { name: true },
      });
      const existingNames = new Set(existingDietaries.map((d) => d.name));
      const invalid = uniqueNames.filter((n) => !existingNames.has(n));
      if (invalid.length > 0) {
        return NextResponse.json(
          { error: `Unknown dietary preferences: ${invalid.join(", ")}` },
          { status: 400 }
        );
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          dietaries: {
            set: uniqueNames.map((name) => ({ name })),
          },
        },
      });

      return NextResponse.json({ dietaries: uniqueNames }, { status: 200 });
    }

    if (field === "username") {
      data.username = parseRequiredTrimmedString(
        body.value,
        "Value must be a string",
        "Value cannot be empty"
      );
    } else if (field === "email") {
      data.email = parseRequiredTrimmedString(
        body.value,
        "Value must be a string",
        "Value cannot be empty"
      );
    } else if (field === "name") {
      data.name = parseRequiredTrimmedString(
        body.value,
        "Value must be a string",
        "Value cannot be empty"
      );
    } else if (field === "dateOfBirth") {
      data.dateOfBirth = parseNullableDateString(
        body.value,
        "Date of birth must be a string",
        "Date of birth must be a valid date"
      );
    } else if (field === "country") {
      data.country = parseNullableString(body.value, "Value must be a string");
    } else if (field === "city") {
      data.city = parseNullableString(body.value, "Value must be a string");
    }

    // Persist update and return only profile-relevant fields to the client.
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data,
      select: {
        username: true,
        email: true,
        name: true,
        dateOfBirth: true,
        country: true,
        city: true,
        avatar: {
          select: {
            url: true,
          },
        },
      },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error: unknown) {
    // Prisma P2002: unique constraint violation (likely username/email).
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2002") {
        return NextResponse.json({ error: "Username or email already in use" }, { status: 409 });
      }
    }

    // Known request validation failures from helper parsers.
    if (error instanceof RequestValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Generic runtime errors surfaced as client-readable 400 responses.
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Fallback for non-Error throwables.
    return NextResponse.json({ error: "Could not update profile" }, { status: 500 });
  }
}
