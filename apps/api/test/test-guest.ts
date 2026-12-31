import type { LoginCodeChallenge } from "@occasio/contracts";
import { readCookie, type startApi } from "./start-api.js";

let lastGuest = 0;

/** Logs in a new guest and returns their cookie. The API must show login codes. */
export async function logInNewGuest(
  api: Awaited<ReturnType<typeof startApi>>,
  site: string,
): Promise<string> {
  lastGuest += 1;
  const phone = `0161${String(process.pid % 1000).padStart(3, "0")}${String(lastGuest).padStart(4, "0")}`;
  // Each guest has their own address, because the login limits count those.
  const ip = `10.0.${process.pid % 250}.${lastGuest}`;
  const sent = await api.send("POST", "/guest/login-code", {
    site,
    ip,
    body: { identifier: phone },
  });
  const { challengeId, demoCode: code } = (await sent.json()) as LoginCodeChallenge;
  return readCookie(
    await api.send("POST", "/guest/login", { site, ip, body: { challengeId, code } }),
  );
}
