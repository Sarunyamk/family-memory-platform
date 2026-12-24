import type {
  ApiEnvelope,
  ApiErrorPayload,
  ApiFieldError,
  ApiSuccessEnvelope,
} from "./api-envelope";
import { createFallbackApiErrorPayload } from "./api-error-payload";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseFieldErrors(value: unknown): ApiFieldError[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const fieldErrors = value.filter(
    (entry): entry is ApiFieldError =>
      isRecord(entry) && typeof entry.field === "string" && typeof entry.code === "string",
  );
  return fieldErrors.length > 0 ? fieldErrors : undefined;
}

function parseErrorPayload(value: unknown): ApiErrorPayload | null {
  if (!isRecord(value)) return null;
  if (typeof value.code !== "string" || typeof value.message !== "string") return null;

  const fieldErrors = parseFieldErrors(value.fieldErrors);
  return {
    code: value.code,
    message: value.message,
    ...(fieldErrors ? { fieldErrors } : {}),
    ...(typeof value.retryable === "boolean" ? { retryable: value.retryable } : {}),
    ...(typeof value.retryAfterSeconds === "number" && Number.isFinite(value.retryAfterSeconds)
      ? { retryAfterSeconds: value.retryAfterSeconds }
      : {}),
    ...(isRecord(value.details) ? { details: value.details } : {}),
  };
}

function parseSuccessEnvelope<T>(body: Record<string, unknown>): ApiSuccessEnvelope<T> | null {
  if (body.ok !== true || typeof body.requestId !== "string" || !("data" in body)) return null;
  return { ok: true, data: body.data as T, requestId: body.requestId };
}

function parseEnvelope<T>(body: unknown): ApiEnvelope<T> | null {
  if (!isRecord(body) || typeof body.requestId !== "string") return null;
  if (body.ok === true) return parseSuccessEnvelope<T>(body);
  if (body.ok !== false) return null;

  const error = parseErrorPayload(body.error);
  return error ? { ok: false, error, requestId: body.requestId } : null;
}

/**
 * Parses the frozen `{ ok, data | error, requestId }` API envelope from a
 * fetch response. Non-JSON or unknown shapes collapse to the generic internal
 * error so UI never displays raw gateway/HTML output.
 */
export async function readApiEnvelope<T>(response: Response): Promise<ApiEnvelope<T>> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  return (
    parseEnvelope<T>(body) ?? {
      ok: false,
      error: createFallbackApiErrorPayload(),
      requestId: "client-fallback",
    }
  );
}
