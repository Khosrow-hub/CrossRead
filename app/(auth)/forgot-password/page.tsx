"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      setSent(true);
      setLoading(false);
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div>
        <h1 className="nr-auth-title">Check your email</h1>
        <p
          style={{
            fontSize: "0.9rem",
            color: "var(--nr-text-soft)",
            lineHeight: 1.6,
            marginBottom: "1.5rem",
            textAlign: "center",
          }}
        >
          If an account exists for {email}, a reset link has been sent. In
          development, the link is printed in the server terminal.
        </p>
        <Link
          href="/login"
          className="nr-link"
          style={{
            display: "block",
            textAlign: "center",
            fontSize: "0.9rem",
          }}
        >
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="nr-auth-title">Reset your password</h1>
      <p
        style={{
          fontSize: "0.9rem",
          color: "var(--nr-text-soft)",
          marginBottom: "1.5rem",
          textAlign: "center",
        }}
      >
        Enter the email you used to register.
      </p>

      <form onSubmit={handleSubmit}>
        {error && <div className="nr-error">{error}</div>}

        <div style={{ marginBottom: "1.5rem" }}>
          <label className="nr-auth-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="nr-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <button type="submit" className="nr-button" disabled={loading}>
          {loading ? "Sending" : "Send reset link"}
        </button>
      </form>

      <p
        style={{
          marginTop: "1.5rem",
          fontSize: "0.85rem",
          color: "var(--nr-text-soft)",
          textAlign: "center",
        }}
      >
        <Link href="/login" className="nr-link" style={{ fontSize: "0.85rem" }}>
          Back to log in
        </Link>
      </p>
    </div>
  );
}