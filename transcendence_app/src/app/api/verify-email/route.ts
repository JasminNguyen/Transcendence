import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import sha256 from "@/lib/crypto";

/**
 * Redirects to the verify-email error page with a specific failure reason.
 *
 * @param req - Incoming request used as base URL for redirect creation.
 * @param reason - Error reason key consumed by the error page.
 * @returns Redirect response to the verify-email error route.
 */
function errorRedirect(req: Request, reason: string) {
  return NextResponse.redirect(new URL(`/verifyEmail/error?reason=${reason}`, req.url));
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
  if (!token)
    return errorRedirect(req, "missing_token");

  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: sha256(token) },
  });
  if (!record)
    return errorRedirect(req, "invalid_token");

  if (record.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: record.id } });
    return errorRedirect(req, "expired_token");
  }

  await consumeToken(record);
  return NextResponse.redirect(new URL("/login?verified=true", req.url));
}
