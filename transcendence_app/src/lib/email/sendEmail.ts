import nodemailer from "nodemailer";
import { buildVerificationEmailContent } from "./verificationEmailContent";

/**
 * Creates a nodemailer transporter from environment variables.
 * Expects EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS to be set.
 */
function createTransporter() {
  if (process.env.NODE_ENV === "test") {
    return nodemailer.createTransport({ jsonTransport: true });
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT ? Number(process.env.EMAIL_PORT) : 587,
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

/**
 * Sends an email-verification link to a newly registered user.
 *
 * @param toEmail - Recipient e-mail address.
 * @param token   - The raw verification token (will be embedded in the link).
 * @param baseUrl - Origin to use when building the verification link. Callers
 *                  should derive this from the incoming signup/resend request
 *                  (via `getRequestOrigin`) so the emailed link points back to
 *                  whichever host the user actually signed up on.
 */
export async function sendVerificationEmail(
  toEmail: string,
  token: string,
  baseUrl: string
): Promise<void> {
  const verifyUrl = `${baseUrl}/api/verify-email?token=${encodeURIComponent(token)}`;
  const transporter = createTransporter();
  const emailContent = buildVerificationEmailContent(verifyUrl);

  await transporter.sendMail({
    from: process.env.EMAIL_FROM ?? `"RecipeApp" <no-reply@recipeapp.example>`,
    to: toEmail,
    subject: emailContent.subject,
    text: emailContent.text,
    html: emailContent.html,
  });
}
