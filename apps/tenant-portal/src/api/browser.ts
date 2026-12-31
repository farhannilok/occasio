import { type ApiError, apiErrorSchema } from "@occasio/contracts";

export type ApiMethod = "POST" | "PUT" | "DELETE";

type ApiResult = { data: unknown; error?: undefined } | { error: ApiError };

/** Sends an object, or a file as it is, to the API. Failures come back as a value, because they are normal. */
export async function sendToApi(
  path: string,
  body: object = {},
  method: ApiMethod = "POST",
): Promise<ApiResult> {
  const isFile = body instanceof File;
  try {
    const response = await fetch(`/api${path}`, {
      method,
      headers: { "Content-Type": isFile ? body.type : "application/json" },
      body: isFile ? body : JSON.stringify(body),
    });
    const data: unknown = response.status === 204 ? null : await response.json();
    return response.ok ? { data } : { error: apiErrorSchema.parse(data) };
  } catch {
    // No connection, or a reply that did not come from our API.
    return { error: { code: "INTERNAL_ERROR" } };
  }
}
