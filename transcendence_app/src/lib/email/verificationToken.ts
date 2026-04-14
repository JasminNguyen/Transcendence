import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import sha256 from "@/lib/crypto";

/**
 * Replaces any existing verification token for a user and returns a new raw token.
 *
 * @param userId - User identifier owning the verification token.
 * @returns Newly generated raw verification token for email delivery.
 */
export async function rotateVerificationToken(userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({ where: { userId } }),
    prisma.emailVerificationToken.create({
      data: { tokenHash: sha256(rawToken), userId, expiresAt },
    }),
  ]);

  return rawToken;
}
