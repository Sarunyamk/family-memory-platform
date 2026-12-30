import type { ApiEnvelope } from "./api-envelope";
import { createFallbackApiErrorPayload } from "./api-error-payload";
import { withCsrfHeader } from "./csrf";
import { readApiEnvelope } from "./read-api-envelope";

export type JsonEnvelopeMethod = "POST" | "PATCH" | "PUT" | "DELETE";

export type SendJsonEnvelopeParams = {
  url: string;
  method: JsonEnvelopeMethod;
  body?: unknown;
  idempotencyKey?: string;
};

/**
 * Same-origin JSON mutation for route handlers that reply with the frozen API
 * envelope. Sends `Idempotency-Key` only when the caller provides one, echoes
 * the CSRF double-submit cookie in `X-CSRF-Token`, and collapses network
 * failures to the generic fallback error payload.
 */
export async function sendJsonEnvelope<T>(params: SendJsonEnvelopeParams): Promise<ApiEnvelope<T>> {
  try {
    const headers: Record<string, string> = { accept: "application/json" };
    if (params.body !== undefined) headers["content-type"] = "application/json";
    if (params.idempotencyKey) headers["Idempotency-Key"] = params.idempotencyKey;
    const response = await fetch(params.url, {
      method: params.method,
      headers: withCsrfHeader(headers),
      credentials: "same-origin",
      cache: "no-store",
      ...(params.body !== undefined ? { body: JSON.stringify(params.body) } : {}),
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
