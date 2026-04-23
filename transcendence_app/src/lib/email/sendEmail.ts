import nodemailer from "nodemailer";
import { buildVerificationEmailContent } from "./verificationEmailContent";
import { getAppUrl } from "@/lib/appConfig";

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
 * SECURITY: the link must be built from a trusted configured value (APP_URL),
 * never from the incoming request's Host/X-Forwarded-Host. The actor triggering
 * the send (signup or resend) is not necessarily the recipient, so a request-
 * derived origin would let an attacker with a spoofed Host header phish a
 * victim via a legitimately-sent email that points to attacker-controlled
 * infrastructure. Host-header injection, textbook account-takeover precursor.
 *
 * @param toEmail - Recipient e-mail address.
 * @param token   - The raw verification token (will be embedded in the link).
 */
export async function sendVerificationEmail(toEmail: string, token: string): Promise<void> {
  const appUrl = getAppUrl();
  const verifyUrl = `${appUrl}/api/verify-email?token=${encodeURIComponent(token)}`;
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
