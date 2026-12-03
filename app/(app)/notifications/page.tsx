import Link from "next/link";
import { eq, desc, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { notifications, users, projects } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/require-user";

function relativeTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function messageFor(
  type: string,
  actor: string,
  projectName: string | null
): string {
  const project = projectName ?? "your project";
  switch (type) {
    case "suggestion_received":
      return `${actor} suggested an edit to a note in ${project}`;
    case "suggestion_accepted":
      return `${actor} accepted your suggestion on ${project}`;
    case "suggestion_declined":
      return `${actor} declined your suggestion on ${project}`;
    case "project_forked":
      return `${actor} started their own version of ${project}`;
    case "comment_received":
      return `${actor} replied to one of your notes in ${project}`;
    default:
      return `New activity on ${project}`;
  }
}

function linkFor(
  type: string,
  projectId: string | null,
  suggestionId: string | null
): string {
  if (type === "suggestion_received" && projectId) {
    return `/projects/${projectId}`;
  }
  if (projectId) {
    return `/projects/${projectId}`;
  }
  return "/library";
}

export default async function NotificationsPage() {
  const user = await requireUser();

  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      isRead: notifications.isRead,
      createdAt: notifications.createdAt,
      projectId: notifications.projectId,
      projectName: projects.name,
      suggestionId: notifications.suggestionId,
      actorUsername: users.username,
      actorDisplayName: users.displayName,
    })
    .from(notifications)
    .innerJoin(users, eq(notifications.actorId, users.id))
    .leftJoin(projects, eq(notifications.projectId, projects.id))
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(eq(notifications.userId, user.id), eq(notifications.isRead, false))
    );

  const unread = rows.filter((r) => !r.isRead).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div
        className="nr-surface"
        style={{
          padding: "2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "1.6rem",
              fontWeight: 800,
              color: "var(--nr-text)",
              letterSpacing: "-0.02em",
              marginBottom: "0.4rem",
            }}
          >
            Notifications
          </h1>
          <p
            style={{
              fontSize: "0.9rem",
              color: "var(--nr-text-soft)",
            }}
          >
            Activity on your projects and your notes.
          </p>
        </div>
        {unread > 0 && (
          <div
            className="nr-inset"
            style={{
              padding: "0.5rem 0.9rem",
              borderRadius: "0.6rem",
              fontSize: "0.8rem",
              fontWeight: 700,
              color: "var(--nr-text)",
            }}
          >
            {unread} new
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="nr-surface" style={{ padding: "2rem" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem",
              alignItems: "flex-start",
              maxWidth: "32rem",
            }}
          >
            <div
              style={{
                fontSize: "0.7rem",
                color: "var(--nr-text-soft)",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                fontWeight: 700,
              }}
            >
              No notifications yet
            </div>
            <div
              style={{
                fontSize: "1.15rem",
                fontWeight: 700,
                color: "var(--nr-text)",
              }}
            >
              Quiet for now
            </div>
            <p
              style={{
                fontSize: "0.9rem",
                color: "var(--nr-text-soft)",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              When another reader forks your project, suggests an edit, or
              replies to one of your notes, it appears here.
            </p>
            <Link
              href="/library"
              className="nr-button"
              style={{
                width: "auto",
                textDecoration: "none",
                marginTop: "0.5rem",
              }}
            >
              Back to library
            </Link>
          </div>
        </div>
      ) : (
        <div className="nr-surface" style={{ padding: "0.5rem" }}>
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {rows.map((n, index) => {
              const actor = n.actorDisplayName ?? n.actorUsername;
              const isLast = index === rows.length - 1;
              return (
                <li
                  key={n.id}
                  style={{
                    borderBottom: isLast
                      ? "none"
                      : "1px solid var(--nr-shadow-dark)",
                  }}
                >
                  <Link
                    href={linkFor(n.type, n.projectId, n.suggestionId)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "1rem 1.25rem",
                      textDecoration: "none",
                      gap: "1rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: "12rem" }}>
                      <div
                        style={{
                          fontSize: "0.95rem",
                          color: "var(--nr-text)",
                          fontWeight: n.isRead ? 500 : 700,
                        }}
                      >
                        {messageFor(n.type, actor, n.projectName)}
                      </div>
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--nr-text-soft)",
                          marginTop: "0.25rem",
                        }}
                      >
                        {relativeTime(n.createdAt)}
                      </div>
                    </div>
                    {!n.isRead && (
                      <span
                        style={{
                          display: "inline-block",
                          width: "0.5rem",
                          height: "0.5rem",
                          borderRadius: "50%",
                          background: "var(--nr-accent)",
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}