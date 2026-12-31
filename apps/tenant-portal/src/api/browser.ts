import { type ApiError, apiErrorSchema } from "@occasio/contracts";

export type ApiMethod = "GET" | "POST" | "PUT" | "DELETE";

/** Long enough for a photo on a slow phone. Without a limit, a button could spin forever. */
const UPLOAD_TIMEOUT_MS = 60_000;
const TIMEOUT_MS = 15_000;

type ApiResult = { data: unknown; error?: undefined } | { error: ApiError };

/** Sends an object, or a file as it is, to the API. Failures come back as a value, because they are normal. */
export async function sendToApi(
  path: string,
  body: object = {},
  method: ApiMethod = "POST",
): Promise<ApiResult> {
  const isFile = body instanceof File;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal: AbortSignal.timeout(isFile ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS),
      ...(method !== "GET" && {
        headers: { "Content-Type": isFile ? body.type : "application/json" },
        body: isFile ? body : JSON.stringify(body),
      }),
    });
  } catch {
    // No internet, or no answer in time.
    return { error: { code: "CONNECTION_FAILED" } };
  }
  try {
    const data: unknown = response.status === 204 ? null : await response.json();
    return response.ok ? { data } : { error: apiErrorSchema.parse(data) };
  } catch {
    // A reply that did not come from our API, for example while it restarts.
    return { error: { code: "INTERNAL_ERROR" } };
  }
}
