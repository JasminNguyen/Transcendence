import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import sha256 from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  parseJsonOrThrow,
  parseNullableDateString,
  parseNullableString,
  parseRequiredTrimmedString,
  RequestValidationError,
} from "@/lib/requestValidation";

type UpdatableField = "username" | "email" | "name" | "dateOfBirth" | "country" | "city";

type UpdateProfileBody = {
  field?: unknown;
  value?: unknown;
};

const updatableFields = new Set<UpdatableField>([
  "username",
  "email",
  "name",
  "dateOfBirth",
  "country",
  "city",
]);

/**
 * Updates a single profile field for the authenticated user.
 *
 * @param req Incoming HTTP request with JSON body `{ field, value }`.
 * @returns JSON response with updated profile fields or an error payload.
 */
export async function PATCH(req: Request) {
  const token = (await cookies()).get("session")?.value;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tokenHash = sha256(token);

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    select: {
      userId: true,
      expiresAt: true,
    },
  });

  if (!session || session.expiresAt < new Date()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: UpdateProfileBody;
  try {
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

  try {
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
        "Value cannot be empty",
      );
    } else if (field === "email") {
      data.email = parseRequiredTrimmedString(
        body.value,
        "Value must be a string",
        "Value cannot be empty",
      );
    } else if (field === "name") {
      data.name = parseRequiredTrimmedString(
        body.value,
        "Value must be a string",
        "Value cannot be empty",
      );
    } else if (field === "dateOfBirth") {
      data.dateOfBirth = parseNullableDateString(
        body.value,
        "Date of birth must be a string",
        "Date of birth must be a valid date",
      );
    } else if (field === "country") {
      data.country = parseNullableString(body.value, "Value must be a string");
    } else if (field === "city") {
      data.city = parseNullableString(body.value, "Value must be a string");
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data,
      select: {
        username: true,
        email: true,
        name: true,
        dateOfBirth: true,
        country: true,
        city: true,
      },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Username or email already in use" },
        { status: 409 },
      );
    }

    if (error instanceof RequestValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Could not update profile" }, { status: 500 });
  }
}