type SendResetEmailInput = {
  to: string;
  username: string;
  resetUrl: string;
};

export async function sendPasswordResetEmail(input: SendResetEmailInput) {
  if (process.env.NODE_ENV !== "production") {
    console.log("");
    console.log("=== PASSWORD RESET LINK ===");
    console.log(`User: ${input.username} <${input.to}>`);
    console.log(input.resetUrl);
    console.log("===========================");
    console.log("");
    return;
  }

  // Production email sending is not wired up yet.
  // When you have a service (Resend, Brevo, SMTP), call it here.
  // Until then, log to server output so the operator can help manually.
  console.warn(
    "[email] Password reset requested but no email provider is configured.",
    input.to
  );
}