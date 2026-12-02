import { spawn, execSync } from "child_process";
import { setTimeout as sleep } from "timers/promises";

const TEST_PORT = 3100;

function killAnythingOnPort(port: number) {
  try {
    const out = execSync(`netstat -ano | findstr :${port}`, {
      encoding: "utf-8",
    });
    const pids = new Set<string>();
    for (const line of out.split("\n")) {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && /^\d+$/.test(pid) && pid !== "0") pids.add(pid);
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /F /T /PID ${pid}`, { stdio: "ignore" });
        console.log(`Killed stale process on port ${port} (pid ${pid})`);
      } catch {}
    }
  } catch {
    // no process on the port, that is fine
  }
}

async function waitForServer(url: string, timeoutMs: number): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status === 200 || res.status === 401) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`Server did not start at ${url} in ${timeoutMs}ms`);
}

async function main() {
  killAnythingOnPort(TEST_PORT);
  await sleep(500);

  console.log("Starting test server on port", TEST_PORT);

  const server = spawn(
    "npx",
    ["next", "dev", "-p", String(TEST_PORT)],
    {
      env: {
        ...process.env,
        NODE_ENV: "test",
        DATABASE_URL:
          process.env.DATABASE_URL ??
          "postgresql://crossread:crossread_dev@127.0.0.1:5434/crossread_test",
      },
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  let serverOutput = "";
  server.stdout?.on("data", (d) => {
    serverOutput += d.toString();
    process.stdout.write(d);
  });
  server.stderr?.on("data", (d) => {
    serverOutput += d.toString();
    process.stderr.write(d);
  });

  server.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.error("Server exited with code", code);
    }
  });

  try {
    await waitForServer(`http://localhost:${TEST_PORT}/api/books`, 60000);
    console.log("Server ready. Running tests.");

    const vitest = spawn("npx", ["vitest", "run"], {
      env: process.env,
      shell: true,
      stdio: "inherit",
    });

    const exitCode = await new Promise<number>((resolve) => {
      vitest.on("exit", (code) => resolve(code ?? 1));
    });

    try {
      execSync(`taskkill /F /T /PID ${server.pid}`, { stdio: "ignore" });
    } catch {}
    process.exit(exitCode);
  } catch (err) {
    console.error("Test runner failed:", err);
    try {
      execSync(`taskkill /F /T /PID ${server.pid}`, { stdio: "ignore" });
    } catch {}
    process.exit(1);
  }
}

main();