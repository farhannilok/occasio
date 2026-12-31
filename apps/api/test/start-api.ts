import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { TEST_DATABASE, TEST_REDIS_URL, TEST_STORAGE } from "./test-services.js";

export const TEST_ROOT_DOMAIN = "occasio.test";
/** Normally about a second, but far longer on a busy computer. */
const START_TIMEOUT_MS = 30_000;

/** What a browser would send along with a request. */
export interface Visit {
  /** The organization's slug, as in the web address. */
  site: string;
  /** Defaults to the site itself. Use null for a request that names no origin. */
  origin?: string | null;
  cookie?: string;
  ip?: string;
  /** An object is sent as JSON, and a Blob as the file it is. */
  body?: object;
}

interface RunningApi {
  url: string;
  send: (method: string, path: string, visit: Visit) => Promise<Response>;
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
      ...TEST_STORAGE,
      ...settings,
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
}

export async function startApi(
  port: number,
  settings: Record<string, string> = {},
): Promise<RunningApi> {
  const api = spawnApi({ APP_ENV: "development", PORT: String(port), ...settings });
  const url = `http://127.0.0.1:${port}/api`;
  const deadline = Date.now() + START_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const isReady = await fetch(`${url}/health`).then(
      (response) => response.ok,
      () => false,
    );
    if (isReady)
      return { url, send: (...request) => send(url, ...request), stop: () => stopApi(api) };
    await wait(50);
  }
  api.kill();
  throw new Error("The API did not start in time");
}

function send(url: string, method: string, path: string, visit: Visit): Promise<Response> {
  const address = `${visit.site}.${TEST_ROOT_DOMAIN}`;
  const origin = visit.origin === undefined ? `https://${address}` : visit.origin;
  return fetch(`${url}${path}`, {
    method,
    headers: {
      "Content-Type": visit.body instanceof Blob ? visit.body.type : "application/json",
      "X-Forwarded-Host": address,
      "X-Forwarded-For": visit.ip ?? "203.0.113.1",
      ...(origin && { Origin: origin }),
      ...(visit.cookie && { Cookie: visit.cookie }),
    },
    body: visit.body instanceof Blob ? visit.body : visit.body && JSON.stringify(visit.body),
  });
}

/** The part of a login reply that the browser sends back on later requests. */
export function readCookie(response: Response): string {
  return response.headers.get("set-cookie")?.split(";")[0] ?? "";
}

async function stopApi(api: ChildProcess): Promise<void> {
  const hasExited = once(api, "exit");
  api.kill("SIGTERM");
  await hasExited;
}
