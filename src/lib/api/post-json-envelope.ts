import type { ApiEnvelope } from "./api-envelope";
import { createFallbackApiErrorPayload } from "./api-error-payload";
import { withCsrfHeader } from "./csrf";
import { readApiEnvelope } from "./read-api-envelope";

/**
 * Same-origin JSON POST for custom route handlers that always reply with the
 * frozen API envelope. Network failures return the generic internal error.
 */
export async function postJsonEnvelope<T>(url: string, body: unknown): Promise<ApiEnvelope<T>> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: withCsrfHeader({ "content-type": "application/json" }),
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    return await readApiEnvelope<T>(response);
  } catch {
    return {
      ok: false,
      error: createFallbackApiErrorPayload(),
      requestId: "client-fallback",
    };
  }
}
