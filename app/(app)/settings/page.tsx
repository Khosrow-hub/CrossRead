import Link from "next/link";
import { requireUser } from "@/lib/auth/require-user";
import { SettingsForm } from "@/features/settings/components/SettingsForm";
import { DeleteAccountButton } from "@/features/settings/components/DeleteAccountButton";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="nr-surface" style={{ padding: "2rem" }}>
        <h1
          style={{
            fontSize: "1.6rem",
            fontWeight: 800,
            color: "var(--nr-text)",
            letterSpacing: "-0.02em",
            marginBottom: "0.4rem",
          }}
        >
          Settings
        </h1>
        <p
          style={{
            fontSize: "0.9rem",
            color: "var(--nr-text-soft)",
            marginBottom: "2rem",
          }}
        >
          These details appear on your projects and on suggestions you send.
        </p>

        <SettingsForm
          initialDisplayName={user.displayName ?? ""}
          initialBio={user.bio ?? ""}
          initialAvatarUrl={user.avatarUrl ?? ""}
        />
      </div>

      <div className="nr-surface" style={{ padding: "2rem" }}>
        <div
          style={{
            fontSize: "0.7rem",
            color: "var(--nr-text-soft)",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            fontWeight: 700,
            marginBottom: "1.25rem",
          }}
        >
          Account
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))",
            gap: "1.25rem",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "0.7rem",
                color: "var(--nr-text-soft)",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                fontWeight: 700,
                marginBottom: "0.35rem",
              }}
            >
              Username
            </div>
            <div
              style={{
                fontSize: "0.95rem",
                fontWeight: 700,
                color: "var(--nr-text)",
              }}
            >
              @{user.username}
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: "0.7rem",
                color: "var(--nr-text-soft)",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                fontWeight: 700,
                marginBottom: "0.35rem",
              }}
            >
              Email
            </div>
            <div
              style={{
                fontSize: "0.95rem",
                fontWeight: 700,
                color: "var(--nr-text)",
                wordBreak: "break-all",
              }}
            >
              {user.email}
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: "0.7rem",
                color: "var(--nr-text-soft)",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                fontWeight: 700,
                marginBottom: "0.35rem",
              }}
            >
              Joined
            </div>
            <div
              style={{
                fontSize: "0.95rem",
                fontWeight: 700,
                color: "var(--nr-text)",
              }}
            >
              {user.createdAt.toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>

      <div className="nr-surface" style={{ padding: "2rem" }}>
        <div
          style={{
            fontSize: "0.7rem",
            color: "var(--nr-text-soft)",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            fontWeight: 700,
            marginBottom: "1.25rem",
          }}
        >
          Legal
        </div>

        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          <li style={{ marginBottom: "0.6rem" }}>
            <Link
              href="/terms"
              className="nr-link"
              style={{ fontSize: "0.9rem" }}
            >
              Terms of Service
            </Link>
          </li>
          <li style={{ marginBottom: "0.6rem" }}>
            <Link
              href="/privacy"
              className="nr-link"
              style={{ fontSize: "0.9rem" }}
            >
              Privacy Policy
            </Link>
          </li>
          <li>
            <Link
              href="/cookies"
              className="nr-link"
              style={{ fontSize: "0.9rem" }}
            >
              Cookies
            </Link>
          </li>
        </ul>
      </div>

      <div
        className="nr-surface"
        style={{
          padding: "2rem",
          border: "1px solid rgba(192, 57, 43, 0.15)",
        }}
      >
        <div
          style={{
            fontSize: "0.7rem",
            color: "#c0392b",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            fontWeight: 700,
            marginBottom: "1rem",
          }}
        >
          Danger zone
        </div>
        <p
          style={{
            fontSize: "0.9rem",
            color: "var(--nr-text)",
            marginBottom: "1.25rem",
            lineHeight: 1.6,
            maxWidth: "36rem",
          }}
        >
          Deleting your account removes everything you have written: projects,
          notes, versions, comments. This cannot be undone. If you want a copy of
          your work first, export any project you care about from its page.
        </p>
        <DeleteAccountButton />
      </div>
    </div>
  );
}