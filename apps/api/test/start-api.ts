import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { TEST_DATABASE, TEST_REDIS_URL } from "./test-services.js";

export const TEST_ROOT_DOMAIN = "occasio.test";
const START_TIMEOUT_MS = 10_000;

interface RunningApi {
  url: string;
  stop: () => Promise<void>;
}

/** Runs the built API as its own process, exactly as a server would. */
export function spawnApi(settings: Record<string, string>): ChildProcess {
  return spawn("node", ["dist/main.js"], {
    env: {
      PATH: process.env.PATH,
      ROOT_DOMAIN: TEST_ROOT_DOMAIN,
      DATABASE_APP_URL: TEST_DATABASE.appUrl,
      DATABASE_PLATFORM_URL: TEST_DATABASE.platformUrl,
      REDIS_URL: TEST_REDIS_URL,
      ...settings,
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
}

export async function startApi(port: number): Promise<RunningApi> {
  const api = spawnApi({ APP_ENV: "development", PORT: String(port) });
  const url = `http://127.0.0.1:${port}/api`;
  const deadline = Date.now() + START_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const isReady = await fetch(`${url}/health`).then(
      (response) => response.ok,
      () => false,
    );
    if (isReady) return { url, stop: () => stopApi(api) };
    await wait(50);
  }
  api.kill();
  throw new Error("The API did not start in time");
}

async function stopApi(api: ChildProcess): Promise<void> {
  const hasExited = once(api, "exit");
  api.kill("SIGTERM");
  await hasExited;
}
