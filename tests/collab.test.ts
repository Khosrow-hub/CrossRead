import { describe, it, expect, beforeAll } from "vitest";
import { execSync } from "child_process";

const baseUrl = "http://localhost:3100";

let aliceCookie = "";
let bobCookie = "";
let aliceProjectId = "";
let aliceAnnotationId = "";
let forkedProjectId = "";
let suggestionId = "";

function psql(sql: string): string {
  const result = execSync(
    `docker exec crossread-postgres psql -U crossread -d crossread_test -t -A -q -F "|" -c "${sql.replace(/"/g, '\\"')}"`,
    { encoding: "utf-8" }
  );
  return result.trim();
}

function truncate() {
  execSync(
    `docker exec crossread-postgres psql -U crossread -d crossread_test -q -c "TRUNCATE TABLE notifications, annotation_comments, suggestions, version_edits, versions, reading_progress, annotations, passages, chapters, projects, books, users, sessions RESTART IDENTITY CASCADE"`,
    { stdio: "pipe" }
  );
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  attempts = 3
): Promise<Response> {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fetch(url, init);
    } catch (err) {
      const code = (err as { cause?: { code?: string } })?.cause?.code;
      if (
        (code === "ECONNRESET" || code === "ECONNREFUSED") &&
        i < attempts - 1
      ) {
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }
      throw err;
    }
  }
  throw new Error("fetch failed");
}

async function registerAndLogin(username: string): Promise<string> {
  const registerRes = await fetchWithRetry(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username,
      email: `${username}@example.com`,
      password: "secret12345",
    }),
  });
  const setCookie = registerRes.headers.get("set-cookie");
  if (!setCookie) throw new Error("no session cookie from register");
  return setCookie.split(";")[0];
}

function seedBook(): { bookId: string; passageId: string } {
  const slug = `test-book-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const sql = `WITH new_book AS (INSERT INTO books (slug, title, author, license) VALUES ('${slug}', 'Test Book', 'Test Author', 'public-domain') RETURNING id), new_chapter AS (INSERT INTO chapters (book_id, title, position) SELECT id, 'Chapter One', 1 FROM new_book RETURNING id), new_passage AS (INSERT INTO passages (chapter_id, text, position) SELECT id, 'This is a test passage with enough words to select from.', 1 FROM new_chapter RETURNING id) SELECT (SELECT id FROM new_book) AS book_id, (SELECT id FROM new_passage) AS passage_id`;
  const result = psql(sql).trim();
  const [bookId, passageId] = result.split("|");
  return { bookId, passageId };
}

beforeAll(async () => {
  truncate();
  aliceCookie = await registerAndLogin("alice");
  bobCookie = await registerAndLogin("bob");
}, 60000);

describe("collaboration loop", () => {
  it("alice creates a public project with a note", async () => {
    const { bookId, passageId } = seedBook();

    const projectRes = await fetchWithRetry(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: aliceCookie },
      body: JSON.stringify({
        bookId,
        name: "Alice's Reading",
        visibility: "public",
      }),
    });
    expect(projectRes.status).toBe(201);
    aliceProjectId = (await projectRes.json()).project.id;

    const noteRes = await fetchWithRetry(
      `${baseUrl}/api/projects/${aliceProjectId}/annotations`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({
          passageId,
          type: "note",
          content: "This passage is about self control.",
        }),
      }
    );
    expect(noteRes.status).toBe(201);
    aliceAnnotationId = (await noteRes.json()).annotation.id;

    const saveRes = await fetchWithRetry(
      `${baseUrl}/api/projects/${aliceProjectId}/save`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ message: "Initial reading" }),
      }
    );
    expect(saveRes.status).toBe(201);
  }, 30000);

  it("bob forks alice's project", async () => {
    const forkRes = await fetchWithRetry(
      `${baseUrl}/api/projects/${aliceProjectId}/fork`,
      { method: "POST", headers: { Cookie: bobCookie } }
    );
    expect(forkRes.status).toBe(201);
    forkedProjectId = (await forkRes.json()).project.id;
    expect(forkedProjectId).not.toBe(aliceProjectId);

    const parent = psql(
      `SELECT forked_from_id FROM projects WHERE id = '${forkedProjectId}'`
    );
    expect(parent).toBe(aliceProjectId);
  }, 30000);

  it("bob suggests an edit on alice's note", async () => {
    const forkNote = psql(
      `SELECT id FROM annotations WHERE project_id = '${forkedProjectId}' LIMIT 1`
    );
    expect(forkNote.length).toBeGreaterThan(0);

    const suggestRes = await fetchWithRetry(
      `${baseUrl}/api/projects/${forkedProjectId}/suggestions`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: bobCookie },
        body: JSON.stringify({
          targetAnnotationId: forkNote,
          proposedContent: "This passage is about the difference between control and reaction.",
          note: "Adds the distinction between control and reaction.",
        }),
      }
    );
    expect(suggestRes.status).toBe(201);
    suggestionId = (await suggestRes.json()).suggestion.id;

    const suggestionTarget = psql(
      `SELECT target_annotation_id FROM suggestions WHERE id = '${suggestionId}'`
    );
    expect(suggestionTarget).toBe(aliceAnnotationId);
  }, 30000);

  it("alice accepts bob's suggestion", async () => {
    const acceptRes = await fetchWithRetry(
      `${baseUrl}/api/suggestions/${suggestionId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: aliceCookie },
        body: JSON.stringify({ action: "accept" }),
      }
    );
    expect(acceptRes.status).toBe(200);

    const status = psql(
      `SELECT status FROM suggestions WHERE id = '${suggestionId}'`
    );
    expect(status).toBe("accepted");

    const newContent = psql(
      `SELECT content FROM annotations WHERE id = '${aliceAnnotationId}'`
    );
    expect(newContent).toBe(
      "This passage is about the difference between control and reaction."
    );
  }, 30000);

  it("bob comments on alice's note", async () => {
    const commentRes = await fetchWithRetry(
      `${baseUrl}/api/annotations/${aliceAnnotationId}/comments`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: bobCookie },
        body: JSON.stringify({
          content: "I think it is about more than that, but I agree.",
        }),
      }
    );
    expect(commentRes.status).toBe(201);

    const commentCount = psql(
      `SELECT count(*) FROM annotation_comments WHERE annotation_id = '${aliceAnnotationId}'`
    );
    expect(commentCount).toBe("1");
  }, 30000);

  it("alice exports her project as markdown and json", async () => {
    const mdRes = await fetchWithRetry(
      `${baseUrl}/api/projects/${aliceProjectId}/export/markdown`,
      { headers: { Cookie: aliceCookie } }
    );
    expect(mdRes.status).toBe(200);
    const md = await mdRes.text();
    expect(md).toContain("Alice's Reading");
    expect(md).toContain("This passage is about the difference between control");
    expect(md).toContain("Chapter One");

    const jsonRes = await fetchWithRetry(
      `${baseUrl}/api/projects/${aliceProjectId}/export/json`,
      { headers: { Cookie: aliceCookie } }
    );
    expect(jsonRes.status).toBe(200);
    const data = await jsonRes.json();
    expect(data.project.name).toBe("Alice's Reading");
    expect(data.book.title).toBe("Test Book");
    expect(data.chapters.length).toBeGreaterThan(0);
    expect(data.chapters[0].passages[0].annotations.length).toBe(1);
    expect(data.chapters[0].passages[0].annotations[0].content).toContain(
      "difference between control"
    );
  }, 30000);

  it("bob cannot read alice's private project", async () => {
    const privateRes = await fetchWithRetry(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: aliceCookie },
      body: JSON.stringify({
        bookId: (
          await (
            await fetchWithRetry(`${baseUrl}/api/books`, {
              headers: { Cookie: aliceCookie },
            })
          ).json()
        ).books[0].id,
        name: "Alice Private",
        visibility: "private",
      }),
    });
    expect(privateRes.status).toBe(201);
    const privateId = (await privateRes.json()).project.id;

    const tryRes = await fetchWithRetry(
      `${baseUrl}/api/projects/${privateId}`,
      { headers: { Cookie: bobCookie } }
    );
    expect(tryRes.status).toBe(404);
  }, 30000);
});