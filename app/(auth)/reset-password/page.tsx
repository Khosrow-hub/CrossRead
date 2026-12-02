"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      router.push("/library");
      router.refresh();
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div>
        <h1 className="nr-auth-title">Invalid link</h1>
        <p
          style={{
            fontSize: "0.9rem",
            color: "var(--nr-text-soft)",
            lineHeight: 1.6,
            marginBottom: "1.5rem",
            textAlign: "center",
          }}
        >
          This reset link is missing its token. Request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="nr-link"
          style={{ display: "block", textAlign: "center", fontSize: "0.9rem" }}
        >
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="nr-auth-title">Choose a new password</h1>

      <form onSubmit={handleSubmit}>
        {error && <div className="nr-error">{error}</div>}

        <div style={{ marginBottom: "1.5rem" }}>
          <label className="nr-auth-label" htmlFor="password">
            New password
          </label>
          <input
            id="password"
            type="password"
            className="nr-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            minLength={8}
          />
        </div>

        <button type="submit" className="nr-button" disabled={loading}>
          {loading ? "Saving" : "Save new password"}
        </button>
      </form>
    </div>
  );
}