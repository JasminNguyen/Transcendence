import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { sendVerificationEmail } from "@/lib/email/sendEmail";
import { rotateVerificationToken } from "@/lib/email/verificationToken";
import { logger } from "@/lib/logger";
import { getRequestOrigin } from "@/lib/appConfig";

const SILENT_SUCCESS = {
  message: "If that address is registered, a new link has been sent.",
};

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
  sendVerificationEmail(user.email, rawToken, getRequestOrigin(req)).catch((err) =>
    logger.error("Failed to resend verification email:", err)
  );

  return NextResponse.json(SILENT_SUCCESS);
}
