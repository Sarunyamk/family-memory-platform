import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

export type BetterAuthRequestResult = { ok: true } | { ok: false; error: ApiErrorPayload };

/**
 * Better Auth keeps native success payloads (with Set-Cookie headers) and
 * normalizes only error envelopes. Any 2xx response is treated as success;
 * non-2xx responses are parsed through the frozen error envelope.
 */
export async function postBetterAuthRequest(
  url: string,
  body: unknown,
): Promise<BetterAuthRequestResult> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: withCsrfHeader({ "content-type": "application/json" }),
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    if (response.ok) return { ok: true };

    const envelope = await readApiEnvelope<never>(response);
    return envelope.ok
      ? { ok: false, error: createFallbackApiErrorPayload() }
      : { ok: false, error: envelope.error };
  } catch {
    return { ok: false, error: createFallbackApiErrorPayload() };
  }
}
