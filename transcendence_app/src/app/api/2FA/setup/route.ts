//POST /api/2FA/setup - Enable two-factor authentication for a user
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import checkUserLoggedIn from "@/lib/authCookie";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { generateTOTP, generateOTPAuthUrl } from "@/lib/2FA/setup"; //helper function to generate a TOTP secret and otpauth URL for the user

/**
 * brief - API route for setting up two-factor authentication for a user. Generates a TOTP secret, saves it to the database, and returns a QR code data URL that the frontend can use to display the QR code for the user to scan with their 2FA app.
 * params - none
 * @returns JSON response with { qrDataUrl, otpauth } where qrDataUrl is a data URL for the QR code image and otpauth is the otpauth URL that can be used to generate the QR code (useful for testing)
 */
export async function POST() {
  const user = await checkUserLoggedIn();

  const secret = generateTOTP(); //generates a random secret that will get stored in the database + app (used to generate the TOTP codes for this user)
  const otpauth = generateOTPAuthUrl({
    //generates the otpauth URL (used to generate the QR code which constains also metadata about the user and the app, so that when the user scans the QR code with their 2FA app, it knows which account and app this secret is for)
    email: user.email,
    issuer: "RecipeApp",
    secret,
  });

  const qrDataUrl = await QRCode.toDataURL(otpauth); //generate QR code image from the otpauth URL

  //save the secret to the database for this user, so that when they log in and provide a 2FA code, we can verify it using this secret
  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorTemp: secret },
  });

  return NextResponse.json({ qrDataUrl, otpauth }); //return the QR code data URL and otpauth URL to the frontend
}
