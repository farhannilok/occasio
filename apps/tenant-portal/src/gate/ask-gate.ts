import {
  type ApiError,
  type GateCounts,
  type GateTicket,
  gateCountsSchema,
  gateTicketSchema,
} from "@occasio/contracts";
import { type ApiMethod, sendToApi } from "@/api/browser";

type TicketResult = { ticket: GateTicket; error?: undefined } | { error: ApiError };

/** Every question about a ticket gets the whole ticket back, as it is now. */
async function askForTicket(path: string, method: ApiMethod, body?: object): Promise<TicketResult> {
  const result = await sendToApi(path, body, method);
  if (result.error) return { error: result.error };
  const ticket = gateTicketSchema.safeParse(result.data);
  return ticket.success ? { ticket: ticket.data } : { error: { code: "INTERNAL_ERROR" } };
}

export function findTicket(eventId: string, code: string): Promise<TicketResult> {
  return askForTicket("/staff/gate/find", "POST", { eventId, code });
}

export type GateStep = "entry" | "goodies";

export function confirmStep(
  ticketId: string,
  step: GateStep,
  attemptId: string,
): Promise<TicketResult> {
  return askForTicket(`/staff/gate/tickets/${ticketId}/${step}`, "PUT", { attemptId });
}

export function undoStep(ticketId: string, step: GateStep): Promise<TicketResult> {
  return askForTicket(`/staff/gate/tickets/${ticketId}/${step}`, "DELETE");
}

/** Null when it did not work. The number is only for information, so nobody has to know. */
export async function findCounts(eventId: string): Promise<GateCounts | null> {
  const result = await sendToApi(`/staff/gate/events/${eventId}`, {}, "GET");
  return result.error ? null : (gateCountsSchema.safeParse(result.data).data ?? null);
}
