import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import type { ApiError } from "./api-error";

export function apiErrorResponse(error: ApiError, requestId: string): Response {
  const body = {
    ok: false,
    error: {
      code: error.code,
      message: error.message,
      ...(error.fieldErrors && error.fieldErrors.length > 0
        ? { fieldErrors: error.fieldErrors }
        : {}),
      ...(error.details === undefined ? {} : { details: error.details }),
      ...(error.retryable === undefined ? {} : { retryable: error.retryable }),
      ...(error.retryAfterSeconds === undefined
        ? {}
        : { retryAfterSeconds: error.retryAfterSeconds }),
    },
    requestId,
  };
  const headers = new Headers({ "cache-control": "no-store" });
  if (error.retryAfterSeconds !== undefined) {
    headers.set("retry-after", String(error.retryAfterSeconds));
  }
  return Response.json(body, { status: error.status, headers });
}

export function internalErrorResponse(requestId: string): Response {
  return Response.json(
    {
      ok: false,
      error: {
        code: API_ERROR_CODES.internalError,
        message: API_ERROR_MESSAGES.internalError,
      },
      requestId,
    },
    { status: 500, headers: { "cache-control": "no-store" } },
  );
}
