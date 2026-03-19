import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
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
  | "avatarUrl";

type UpdateProfileBody = {
  field?: unknown;
  value?: unknown;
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

// Explicit allow-list of profile fields that can be updated through this route.
// Keeping this centralized prevents accidental updates to sensitive columns.
const updatableFields = new Set<UpdatableField>([
  "username",
  "email",
  "name",
  "dateOfBirth",
  "country",
  "city",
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

  const field = body.field as UpdatableField;

  //if the field being updated is the avatarUrl, we need to handle it differently by updating the Asset table and linking it to the user's avatar relation. For other fields, we can directly update the User table.
  try {
    if (field === "avatarUrl") {
      const avatarUrl =
        body.value === null ? null : parseNullableString(body.value, "Value must be a string"); // Allow null to remove avatar, otherwise validate as string

      if (avatarUrl === null) {
        // If avatarUrl is null, remove the user's avatar by deleting the related Asset and disconnecting the relation. This assumes a one-to-one relationship between User and Asset for avatars.
        await prisma.asset.deleteMany({
          where: { userAvatarId: user.id },
        });
      } else {
        await prisma.asset.upsert({
          //update the Asset record with the new avatar URL
          where: { userAvatarId: user.id },
          update: {
            kind: "AVATAR",
            storageKey: avatarUrl,
            url: avatarUrl,
            mimeType: inferMimeTypeFromUrl(avatarUrl),
          },
          create: {
            // If no existing avatar Asset, create a new one and connect it to the user's avatar relation
            kind: "AVATAR",
            storageKey: avatarUrl,
            url: avatarUrl,
            mimeType: inferMimeTypeFromUrl(avatarUrl),
            sizeBytes: 0,
            userAvatar: {
              connect: { id: user.id },
            },
          },
        });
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
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Username or email already in use" }, { status: 409 });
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
