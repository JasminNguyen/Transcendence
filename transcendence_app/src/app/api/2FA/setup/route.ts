//POST /api/2FA/setup - Enable two-factor authentication for a user
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import checkUserLoggedIn from "@/lib/authCookie";
import { createTwoFactorSetup } from "@/lib/2FA/setup/createTwoFactorSetup";

/**
 * brief - API route for setting up two-factor authentication for a user. Generates a TOTP secret, saves it to the database, and returns a QR code data URL that the frontend can use to display the QR code for the user to scan with their 2FA app.
 * params - none
 * @returns JSON response with { qrDataUrl, otpauth } where qrDataUrl is a data URL for the QR code image and otpauth is the otpauth URL that can be used to generate the QR code (useful for testing)
 */
export async function POST() {
  const user = await checkUserLoggedIn();
  const data = await createTwoFactorSetup(user);

  return NextResponse.json(data); //return the QR code data URL and otpauth URL to the frontend
}
