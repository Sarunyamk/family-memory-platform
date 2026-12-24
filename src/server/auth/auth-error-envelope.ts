import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { ApiError } from "@/server/http/api-error";
import { apiErrorResponse } from "@/server/http/api-error-response";

function parseRetryAfterSeconds(headers: Headers): number | undefined {
  const raw = headers.get("x-retry-after") ?? headers.get("retry-after");
  if (!raw) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return Math.max(1, Math.ceil(parsed));
}

function mapAuthError(status: number, headers: Headers): ApiError {
  if (status === 401) {
    return new ApiError({
      status: 401,
      code: API_ERROR_CODES.invalidCredentials,
      message: API_ERROR_MESSAGES.invalidCredentials,
    });
  }
  if (status === 403) {
    return new ApiError({
      status: 403,
      code: API_ERROR_CODES.actionForbidden,
      message: API_ERROR_MESSAGES.actionForbidden,
    });
  }
  if (status === 404) {
    return new ApiError({
      status: 404,
      code: API_ERROR_CODES.notFound,
      message: API_ERROR_MESSAGES.notFound,
    });
  }
  if (status === 409) {
    return new ApiError({
      status: 409,
      code: API_ERROR_CODES.stateConflict,
      message: API_ERROR_MESSAGES.stateConflict,
    });
  }
  if (status === 415) {
    return new ApiError({
      status: 415,
      code: API_ERROR_CODES.unsupportedMediaType,
      message: API_ERROR_MESSAGES.unsupportedMediaType,
    });
  }
  if (status === 422) {
    return new ApiError({
      status: 422,
      code: API_ERROR_CODES.validationFailed,
      message: API_ERROR_MESSAGES.validationFailed,
    });
  }
  if (status === 429) {
    return new ApiError({
      status: 429,
      code: API_ERROR_CODES.rateLimited,
      message: API_ERROR_MESSAGES.rateLimited,
      retryAfterSeconds: parseRetryAfterSeconds(headers),
    });
  }
  if (status >= 500) {
    return new ApiError({
      status: 500,
      code: API_ERROR_CODES.internalError,
      message: API_ERROR_MESSAGES.internalError,
    });
  }
  return new ApiError({
    status: 400,
    code: API_ERROR_CODES.malformedRequest,
    message: API_ERROR_MESSAGES.malformedRequest,
  });
}

/**
 * Normalizes Better Auth error responses into the frozen API error envelope
 * without echoing credentials, raw bodies, or internal details. Successful
 * Better Auth payloads stay untouched.
 */
export function normalizeAuthErrorResponse(response: Response, requestId: string): Response {
  if (response.status < 400) return response;
  return apiErrorResponse(mapAuthError(response.status, response.headers), requestId);
}
