import { generateSecret } from "otplib";
import QRCode from "qrcode";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * brief - Helper function to generate a TOTP secret. This secret will be stored in the database and used to generate the TOTP codes for the user.
 * params - none
 * @returns - a randomly generated TOTP secret string
 */
export function generateTOTP() {
  return generateSecret();
}

/**
 * brief - generates an otpauth URL for a user, which can be used to create a QR code that the user can scan with their 2FA app. The otpauth URL contains the user's email, the issuer (app name), and the secret.
 * @param  - an object containing the user's email, the issuer (app name), and the secret
 * @returns - a string representing the otpauth URL that can be used to generate a QR code for 2FA setup
 */
export function generateOTPAuthUrl({
  email,
  issuer,
  secret,
}: {
  email: string;
  issuer: string;
  secret: string;
}) {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
}

/**
 * brief - generates a fresh TOTP secret for the user, persists it as the temp secret,
 * and returns the otpauth URL plus a QR code data URL ready for rendering.
 * Called from both the /api/2FA/setup route and the /2FA setup page so the page
 * never has to self-fetch its own API through the external (nginx) URL.
 */
export async function createTwoFactorSetup(user: User) {
  const secret = generateTOTP();
  const otpauth = generateOTPAuthUrl({
    email: user.email,
    issuer: "RecipeApp",
    secret,
  });
  const qrDataUrl = await QRCode.toDataURL(otpauth);

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorTemp: secret },
  });

  return { qrDataUrl, otpauth };
}
