export type VerificationEmailContent = {
  subject: string;
  text: string;
  html: string;
};

/**
 * Builds the subject and content for the verification email.
 */
export function buildVerificationEmailContent(verifyUrl: string): VerificationEmailContent {
  return {
    subject: "Verify your RecipeApp e-mail address",
    text: `Welcome to RecipeApp!\n\nPlease verify your e-mail address by visiting the following link:\n\n${verifyUrl}\n\nThis link expires in 24 hours.\n\nIf you did not create an account, you can safely ignore this e-mail.`,
    html: `
      <div style="margin:0;padding:24px;background-color:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;">
        <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;border:1px solid #e2e8f0;box-shadow:0 4px 14px rgba(15,23,42,0.06);">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">
            RecipeApp verification
          </p>
          <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2;color:#0f172a;">
            Confirm your email address
          </h1>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#334155;">
            Welcome to <strong>RecipeApp</strong>. Click the button below to verify your email address and activate your account.
          </p>
          <div style="margin:24px 0 28px;text-align:center;">
            <a
              href="${verifyUrl}"
              style="display:inline-block;background:#60a5fa;color:#0f172a;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:12px;font-size:16px;"
            >
              Verify my email
            </a>
          </div>
          <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#475569;">
            This verification link expires in <strong>24 hours</strong>.
          </p>
          <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#475569;">
            If the button does not work, copy and paste this link into your browser:
          </p>
          <p style="margin:0 0 18px;font-size:13px;line-height:1.6;word-break:break-all;color:#2563eb;">
            <a href="${verifyUrl}" style="color:#2563eb;">${verifyUrl}</a>
          </p>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
          <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
            If you did not create an account, you can safely ignore this email.
          </p>
        </div>
      </div>
    `,
  };
}
