import { spawn } from "node:child_process";

const API_HEALTH_URL = "http://localhost:5155/api/health";

async function isDotnetApiRunning() {
  try {
    const res = await fetch(API_HEALTH_URL, {
      signal: AbortSignal.timeout(1200),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function main() {
  const children = [];
  const apiAlreadyRunning = await isDotnetApiRunning();

  if (apiAlreadyRunning) {
    console.log(
      "[dev] Detected running .NET Contact API on http://localhost:5155 (skipping duplicate launch).",
    );
  } else {
    console.log(
      "[dev] Starting ASP.NET Core Contact API on http://localhost:5155...",
    );
    const apiProc = spawn(
      "dotnet",
      [
        "run",
        "--project",
        "backend-dotnet/PortfolioContactApi",
        "--no-launch-profile",
        "--urls",
        "http://localhost:5155",
      ],
      { stdio: "inherit", shell: true },
    );
    children.push(apiProc);
  }

  console.log("[dev] Starting Next.js dev server...");
  const nextProc = spawn("npx", ["next", "dev", "--turbopack"], {
    stdio: "inherit",
    shell: true,
  });
  children.push(nextProc);

  const shutdown = (signal) => {
    for (const child of children) {
      if (!child.killed) {
        child.kill(signal);
      }
    }
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  nextProc.on("exit", (code) => {
    for (const child of children) {
      if (child !== nextProc && !child.killed) {
        child.kill();
      }
    }
    process.exit(code ?? 0);
  });
}

main();
