const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export type OriginCheckInput = {
  method: string;
  origin: string | null;
  referer: string | null;
  allowedOrigins: readonly string[];
};

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function isSafeAuthMethod(method: string): boolean {
  return SAFE_METHODS.has(method.toUpperCase());
}

export function isAllowedAuthOrigin({
  method,
  origin,
  referer,
  allowedOrigins,
}: OriginCheckInput): boolean {
  if (isSafeAuthMethod(method)) return true;

  const refererOrigin = referer ? normalizeOrigin(referer) : null;
  const requestOrigin = origin ? normalizeOrigin(origin) : refererOrigin;
  if (!requestOrigin) return false;

  return allowedOrigins.some((allowed) => normalizeOrigin(allowed) === requestOrigin);
}

import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { ApiError } from "@/server/http/api-error";
import { apiErrorResponse } from "@/server/http/api-error-response";

export function invalidOriginResponse(requestId: string): Response {
  return apiErrorResponse(
    new ApiError({
      status: 403,
      code: API_ERROR_CODES.invalidOrigin,
      message: API_ERROR_MESSAGES.invalidOrigin,
    }),
    requestId,
  );
}

export function invalidCsrfResponse(requestId: string): Response {
  return apiErrorResponse(
    new ApiError({
      status: 403,
      code: API_ERROR_CODES.invalidCsrf,
      message: API_ERROR_MESSAGES.invalidCsrf,
    }),
    requestId,
  );
}

export function publicSignUpDisabledResponse(requestId: string): Response {
  return apiErrorResponse(
    new ApiError({
      status: 404,
      code: API_ERROR_CODES.notFound,
      message: API_ERROR_MESSAGES.notFound,
    }),
    requestId,
  );
}
