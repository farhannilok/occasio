import type { Registration } from "@occasio/contracts";

export type RegistrationStage = "confirmed" | "waitingForPayment" | "expired";

export function readRegistrationStage(registration: Registration): RegistrationStage {
  if (registration.status === "confirmed") return "confirmed";
  const { reservedUntil, serverNow } = registration;
  return Date.parse(reservedUntil) > Date.parse(serverNow) ? "waitingForPayment" : "expired";
}
