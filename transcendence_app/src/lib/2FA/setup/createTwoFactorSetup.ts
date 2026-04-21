import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { generateTOTP, generateOTPAuthUrl } from "@/lib/2FA/setup";

/**
 * brief - helper function that generates a TOTP secret, saves it to the database, and returns a QR code data URL that the frontend can use to display the QR code for the user to scan with their 2FA app. This function is called by the API route for setting up 2FA.
 * @param user 
 * @returns 
 */
export async function createTwoFactorSetup(user: { id: string; email: string }) {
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
