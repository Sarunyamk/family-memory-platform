import type { ApiEnvelope } from "./api-envelope";
import { createFallbackApiErrorPayload } from "./api-error-payload";
import { readApiEnvelope } from "./read-api-envelope";

/**
 * Same-origin JSON GET for route handlers that reply with the frozen API
 * envelope. Network failures return the generic internal error.
 */
export async function getJsonEnvelope<T>(
  url: string,
  options: { signal?: AbortSignal } = {},
): Promise<ApiEnvelope<T>> {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      ...(options.signal ? { signal: options.signal } : {}),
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
