type SendResetEmailInput = {
  to: string;
  username: string;
  resetUrl: string;
};

function buildResetEmailHtml(username: string, resetUrl: string): string {
  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #e0e5ec; border-radius: 16px;">
      <h1 style="font-size: 20px; color: #2e3a4a; margin: 0 0 16px;">Reset your CrossRead password</h1>
      <p style="font-size: 15px; color: #2e3a4a; line-height: 1.6; margin: 0 0 16px;">
        Hi ${username},
      </p>
      <p style="font-size: 15px; color: #2e3a4a; line-height: 1.6; margin: 0 0 24px;">
        Someone requested a password reset for your CrossRead account. If that was you, use the link below. The link is valid for one hour and can only be used once.
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${resetUrl}" style="display: inline-block; background: #2e3a4a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none; font-weight: 600;">Reset password</a>
      </p>
      <p style="font-size: 13px; color: #6b7788; line-height: 1.6; margin: 0 0 8px;">
        If the button does not work, paste this link into your browser:
      </p>
      <p style="font-size: 13px; color: #6b7788; line-height: 1.6; margin: 0 0 24px; word-break: break-all;">
        ${resetUrl}
      </p>
      <p style="font-size: 13px; color: #6b7788; line-height: 1.6; margin: 0;">
        If you did not request a reset, you can ignore this email. Your password will not change.
      </p>
    </div>
  `;
}

export async function sendPasswordResetEmail(input: SendResetEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.log("");
      console.log("=== PASSWORD RESET LINK (no RESEND_API_KEY configured) ===");
      console.log(`User: ${input.username} <${input.to}>`);
      console.log(input.resetUrl);
      console.log("==========================================================");
      console.log("");
    }
    return;
  }

  // When a domain is verified in Resend, change this to that domain.
  // Until then, Resend allows sending only from onboarding@resend.dev.
  const from = "CrossRead <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: "Reset your CrossRead password",
        html: buildResetEmailHtml(input.username, input.resetUrl),
        text: `Hi ${input.username},\n\nSomeone requested a password reset for your CrossRead account. Open this link to choose a new password (valid for one hour):\n\n${input.resetUrl}\n\nIf you did not request this, ignore this email.\n\n${appUrl}`,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[email] Resend send failed", res.status, text);

      if (process.env.NODE_ENV !== "production") {
        console.log("");
        console.log("=== PASSWORD RESET LINK (email failed) ===");
        console.log(input.resetUrl);
        console.log("==========================================");
        console.log("");
      }
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      console.log(`[email] Password reset email sent to ${input.to} via Resend`);
    }
  } catch (err) {
    console.error("[email] Resend request error", err);

    if (process.env.NODE_ENV !== "production") {
      console.log("");
      console.log("=== PASSWORD RESET LINK (network error) ===");
      console.log(input.resetUrl);
      console.log("==========================================");
      console.log("");
    }
  }
}