import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import sha256 from "@/lib/crypto";

// GET /api/verify-email?token=<token>
// Verifies the user's e-mail address using the token sent in the registration e-mail.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/verifyEmail/error?reason=missing_token", req.url));
  }

  const tokenHash = sha256(token);

  // Look up the hashed token in the database
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
  });

  if (!record) {
    return NextResponse.redirect(new URL("/verifyEmail/error?reason=invalid_token", req.url));
  }

  if (record.expiresAt < new Date()) {
    // Clean up the expired token
    await prisma.emailVerificationToken.delete({ where: { id: record.id } });
    return NextResponse.redirect(new URL("/verifyEmail/error?reason=expired_token", req.url));
  }

  // Mark the user's e-mail as verified and remove the token
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: true },
    }),
    prisma.emailVerificationToken.delete({ where: { id: record.id } }),
  ]);

  return NextResponse.redirect(new URL("/login?verified=true", req.url));
}
