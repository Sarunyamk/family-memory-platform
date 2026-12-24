import { IDEMPOTENCY_KEY_HEADER, IDEMPOTENCY_POLICY } from "@/domain/constants/idempotency";
import {
  idempotencyInProgressError,
  idempotencyKeyRequiredError,
  idempotencyKeyReusedError,
  invalidIdempotencyKeyError,
} from "@/server/http/api-errors";
import { ApiError } from "@/server/http/api-error";

export type IdempotencyClass = keyof typeof IDEMPOTENCY_POLICY.ttlMs;

export function readIdempotencyKey(request: Request, required: boolean): string | null {
  const raw = request.headers.get(IDEMPOTENCY_KEY_HEADER);
  if (raw === null || raw.trim() === "") {
    if (required) throw idempotencyKeyRequiredError();
    return null;
  }
  if (!IDEMPOTENCY_POLICY.keyRegex.test(raw)) throw invalidIdempotencyKeyError();
  return raw;
}

export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export type IdempotencyStatusError = {
  retryAfterSeconds: number;
};

export function buildInProgressError(retryAfterSeconds: number): ApiError {
  return idempotencyInProgressError(Math.max(1, retryAfterSeconds));
}

export function buildReusedError(): ApiError {
  return idempotencyKeyReusedError();
}
