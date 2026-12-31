import { type ApiError, loginCodeChallengeSchema } from "@occasio/contracts";
import { sendToApi } from "@/api/browser";
import type { SentCode } from "./login-form";

type RequestResult = { sentCode: SentCode; error?: undefined } | { error: ApiError };

export async function requestLoginCode(identifier: string): Promise<RequestResult> {
  const result = await sendToApi("/guest/login-code", { identifier });
  if (result.error) return { error: result.error };
  return { sentCode: { identifier, challenge: loginCodeChallengeSchema.parse(result.data) } };
}
