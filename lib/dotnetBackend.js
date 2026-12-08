import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

async function checkHealth(baseUrl) {
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForHealth(baseUrl, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await checkHealth(baseUrl)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

export async function ensureDotnetApiRunning(baseUrl) {
  const cleanUrl = baseUrl.replace(/\/$/, "");
  if (await checkHealth(cleanUrl)) {
    return true;
  }

  // Only auto-start locally for localhost/127.0.0.1
  let isLocalTarget = false;
  try {
    const parsed = new URL(cleanUrl);
    isLocalTarget =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }

  const isVercel =
    process.env.VERCEL === "1" || Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);
  if (!isLocalTarget || isVercel) {
    return false;
  }

  if (globalThis.__dotnetBootPromise) {
    return globalThis.__dotnetBootPromise;
  }

  globalThis.__dotnetBootPromise = (async () => {
    try {
      const apiDir = path.join(
        process.cwd(),
        "backend-dotnet",
        "PortfolioContactApi",
      );
      const debugExe = path.join(
        apiDir,
        "bin",
        "Debug",
        "net10.0",
        "PortfolioContactApi.exe",
      );
      const releaseExe = path.join(
        apiDir,
        "bin",
        "Release",
        "net10.0",
        "PortfolioContactApi.exe",
      );

      let command = "dotnet";
      let args = [
        "run",
        "--project",
        apiDir,
        "--no-launch-profile",
        "--urls",
        cleanUrl,
      ];

      if (fs.existsSync(debugExe)) {
        command = debugExe;
        args = ["--urls", cleanUrl];
      } else if (fs.existsSync(releaseExe)) {
        command = releaseExe;
        args = ["--urls", cleanUrl];
      }

      const child = spawn(command, args, {
        cwd: apiDir,
        detached: true,
        windowsHide: true,
        stdio: "ignore",
        env: {
          ...process.env,
          ASPNETCORE_ENVIRONMENT: "Development",
          DOTNET_ENVIRONMENT: "Development",
        },
      });
      child.unref();

      return await waitForHealth(cleanUrl, 8000);
    } catch (err) {
      console.error("Failed to auto-start PortfolioContactApi:", err);
      return false;
    } finally {
      globalThis.__dotnetBootPromise = null;
    }
  })();

  return globalThis.__dotnetBootPromise;
}
