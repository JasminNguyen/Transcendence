import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import sha256 from "@/lib/crypto";

function errorRedirect(req: Request, reason: string) {
  return NextResponse.redirect(new URL(`/verifyEmail/error?reason=${reason}`, req.url));
}

async function consumeToken(record: { id: string; userId: string }) {
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
    prisma.emailVerificationToken.delete({ where: { id: record.id } }),
  ]);
}

// GET /api/verify-email?token=<token>
// Verifies the user's e-mail address using the token sent in the registration e-mail.
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return errorRedirect(req, "missing_token");

  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: sha256(token) },
  });
  if (!record) return errorRedirect(req, "invalid_token");

  if (record.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: record.id } });
    return errorRedirect(req, "expired_token");
  }

  await consumeToken(record);
  return NextResponse.redirect(new URL("/login?verified=true", req.url));
}
