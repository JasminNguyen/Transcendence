import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import sha256 from "@/lib/crypto";

/**
 * Derives the public origin of the incoming request from proxy-forwarded headers,
 * falling back to the connection's own URL. Using `getAppUrl()` here would pin the
 * redirect Location to a configured value (often `https://localhost:8443` behind
 * nginx), which is unreachable for a real remote user clicking an email link.
 */
function getRequestOrigin(req: Request): string {
  const url = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;
  return `${proto}://${host}`;
}

/**
 * Redirects to the verify-email error page with a specific failure reason.
 *
 * @param origin - Base origin inherited from the incoming request.
 * @param reason - Error reason key consumed by the error page.
 * @returns Redirect response to the verify-email error route.
 */
function errorRedirect(origin: string, reason: string) {
  return NextResponse.redirect(new URL(`/verify-email/error?reason=${reason}`, origin));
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
  const origin = getRequestOrigin(req);
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return errorRedirect(origin, "missing_token");

  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: sha256(token) },
  });
  if (!record) return errorRedirect(origin, "invalid_token");

  if (record.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: record.id } });
    return errorRedirect(origin, "expired_token");
  }

  await consumeToken(record);
  return NextResponse.redirect(new URL("/login?verified=true", origin));
}
