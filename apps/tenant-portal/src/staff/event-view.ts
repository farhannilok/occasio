import { z } from "zod";

/** Read on the server, so the page arrives in the view that was chosen last time. */
export const EVENT_VIEW_COOKIE_NAME = "event_view";

/** The list is the default. It shows the most events at once. */
export const eventViewSchema = z.enum(["list", "grid"]).catch("list");
export type EventView = z.infer<typeof eventViewSchema>;
