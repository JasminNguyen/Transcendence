import { generateSecret } from "otplib";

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
