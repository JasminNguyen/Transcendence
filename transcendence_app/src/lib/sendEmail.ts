import nodemailer from "nodemailer";

/**
 * Creates a nodemailer transporter from environment variables.
 * Expects EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS to be set.
 */
function createTransporter() {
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
 */
export async function sendVerificationEmail(toEmail: string, token: string): Promise<void> {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const verifyUrl = `${appUrl}/api/verify-email?token=${encodeURIComponent(token)}`;

  const transporter = createTransporter();

  await transporter.sendMail({
    from: process.env.EMAIL_FROM ?? `"RecipeApp" <no-reply@recipeapp.example>`,
    to: toEmail,
    subject: "Verify your RecipeApp e-mail address",
    text: `Welcome to RecipeApp!\n\nPlease verify your e-mail address by visiting the following link:\n\n${verifyUrl}\n\nThis link expires in 24 hours.\n\nIf you did not create an account, you can safely ignore this e-mail.`,
    html: `
      <p>Welcome to <strong>RecipeApp</strong>!</p>
      <p>Please verify your e-mail address by clicking the link below:</p>
      <p><a href="${verifyUrl}">Verify my e-mail address</a></p>
      <p>This link expires in <strong>24 hours</strong>.</p>
      <p>If you did not create an account, you can safely ignore this e-mail.</p>
    `,
  });
}
