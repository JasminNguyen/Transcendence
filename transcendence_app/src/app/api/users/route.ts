import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import crypto from "crypto";
import sha256 from "@/lib/crypto";
import { sendVerificationEmail } from "@/lib/email/sendEmail";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  username: true,
  createdAt: true,
  updatedAt: true,
};

function requireString(value: unknown, field: string): NextResponse | null {
  if (typeof value !== "string") {
    return NextResponse.json(
      { error: `${field} is required and must be a string` },
      { status: 400 }
    );
  }
  return null;
}

function parseOptionalDate(value: unknown): { date: Date | undefined } | NextResponse {
  if (value === undefined || value === null) return { date: undefined };
  if (typeof value !== "string") {
    return NextResponse.json({ error: "Date of birth must be a string" }, { status: 400 });
  }
  if (value.trim() === "") return { date: undefined };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return NextResponse.json({ error: "Date of birth must be a valid date" }, { status: 400 });
  }
  return { date };
}

type ValidatedBody = {
  email: string;
  name: string;
  username: string;
  password: string;
  dateOfBirth: Date | undefined;
  country: string | undefined;
  city: string | undefined;
};

function validateBody(body: Record<string, unknown>): NextResponse | ValidatedBody {
  const { email, name, username, password, dateOfBirth, country, city } = body;

  const stringChecks: [unknown, string][] = [
    [email, "Email"],
    [name, "Name"],
    [username, "Username"],
    [password, "Password"],
  ];
  for (const [value, field] of stringChecks) {
    const err = requireString(value, field);
    if (err) return err;
  }

  const normalizedEmail = (email as string).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return NextResponse.json({ error: "Email must be a valid email address" }, { status: 400 });
  }

  if ((password as string).length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters long" },
      { status: 400 }
    );
  }

  if (country !== undefined && typeof country !== "string") {
    return NextResponse.json({ error: "Country must be a string" }, { status: 400 });
  }

  if (city !== undefined && typeof city !== "string") {
    return NextResponse.json({ error: "City must be a string" }, { status: 400 });
  }

  const dobResult = parseOptionalDate(dateOfBirth);
  if (dobResult instanceof NextResponse) return dobResult;

  return {
    email: normalizedEmail,
    name: name as string,
    username: username as string,
    password: password as string,
    dateOfBirth: dobResult.date,
    country: country || undefined,
    city: city || undefined,
  };
}

async function createVerificationToken(userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.emailVerificationToken.create({
    data: { tokenHash: sha256(rawToken), userId, expiresAt },
  });
  return rawToken;
}

export async function GET() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, username: true, createdAt: true },
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const validated = validateBody(body);
  if (validated instanceof NextResponse) return validated;

  const { email, name, username, password, dateOfBirth, country, city } = validated;
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: { email, name, username, dateOfBirth, country, city, password: hashedPassword },
      select: USER_PUBLIC_SELECT,
    });

    const rawToken = await createVerificationToken(user.id);
    sendVerificationEmail(user.email, rawToken).catch((err) =>
      console.error("Failed to send verification email:", err)
    );

    return NextResponse.json(user, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating user:", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2002") {
        // Unique constraint failed
        const fields = prismaError.meta?.target || [];
        return NextResponse.json({ error: "Duplicate field(s) found", fields }, { status: 409 });
      }
    }
    return NextResponse.json({ error: "Could not create user" }, { status: 500 });
  }
}
