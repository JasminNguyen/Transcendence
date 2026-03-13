import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from "crypto";
import sha256 from "@/lib/crypto";
import { sendVerificationEmail } from "@/lib/email/sendEmail";

// POST /api/verify-email/resend
// Resends a verification e-mail to the address given in the request body.
// To avoid user enumeration, always returns 200 regardless of whether the address exists.
export async function POST(req: Request) {
  let body: { email?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const email = body.email;
  if (typeof email !== "string") {
    return NextResponse.json({ error: "Email is required and must be a string" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });

  // If user doesn't exist or is already verified, silently succeed to avoid enumeration
  if (!user || user.emailVerified) {
    return NextResponse.json({
      message: "If that address is registered, a new link has been sent.",
    });
  }

  // Delete any existing tokens for this user, then create a fresh one
  await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } });

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.emailVerificationToken.create({
    data: { tokenHash, userId: user.id, expiresAt },
  });

  sendVerificationEmail(user.email, rawToken).catch((err) =>
    console.error("Failed to resend verification email:", err)
  );

  return NextResponse.json({ message: "If that address is registered, a new link has been sent." });
}
