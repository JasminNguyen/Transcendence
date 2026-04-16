import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import sha256 from "@/lib/crypto";

/**
 * Redirects to the verify-email error page with a specific failure reason.
 *
 * @param reason - Error reason key consumed by the error page.
 * @returns Redirect response to the verify-email error route.
 */
const appUrl = process.env.APP_URL ?? "http://localhost:3000";

function errorRedirect(reason: string) {
  return NextResponse.redirect(new URL(`/verify-email/error?reason=${reason}`, appUrl));
}

/**
 * Marks a user's email as verified and removes the consumed verification token.
 *
 * @param record - Verification token database record tied to the user.
 */
async function consumeToken(record: { id: string; userId: string }) {
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
    prisma.emailVerificationToken.delete({ where: { id: record.id } }),
  ]);
}

/**
 * Verifies an email verification token and confirms the associated user account.
 *
 * @param req - Request containing the `token` query parameter.
 * @returns Redirect to login on success or to the verify-email error page on failure.
 */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return errorRedirect("missing_token");

  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: sha256(token) },
  });
  if (!record) return errorRedirect("invalid_token");

  if (record.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: record.id } });
    return errorRedirect("expired_token");
  }

  await consumeToken(record);
  return NextResponse.redirect(new URL("/login?verified=true", appUrl));
}
