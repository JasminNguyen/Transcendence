import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from "crypto";
import sha256 from "@/lib/crypto";
import { sendVerificationEmail } from "@/lib/email/sendEmail";

const SILENT_SUCCESS = {
  message: "If that address is registered, a new link has been sent.",
};

/**
 * Replaces any existing verification token for a user and returns a new raw token.
 *
 * @param userId - User identifier owning the verification token.
 * @returns Newly generated raw verification token for email delivery.
 */
async function rotateVerificationToken(userId: string): Promise<string> {
  await prisma.emailVerificationToken.deleteMany({ where: { userId } });
  const rawToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await prisma.emailVerificationToken.create({
    data: { tokenHash: sha256(rawToken), userId, expiresAt },
  });
  return rawToken;
}

/**
 * Handles verification-email resend requests using a user-enumeration-safe response.
 *
 * @param req - Request containing the email in JSON body.
 * @returns 200 with a generic message for valid/non-existing/already-verified users,
 * or 400 for malformed request payloads.
 */
export async function POST(req: Request) {
  let body: { email?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const { email } = body;
  if (typeof email !== "string") {
    return NextResponse.json({ error: "Email is required and must be a string" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user || user.emailVerified) {
    return NextResponse.json(SILENT_SUCCESS);
  }

  const rawToken = await rotateVerificationToken(user.id);
  sendVerificationEmail(user.email, rawToken).catch((err) =>
    console.error("Failed to resend verification email:", err)
  );

  return NextResponse.json(SILENT_SUCCESS);
}
