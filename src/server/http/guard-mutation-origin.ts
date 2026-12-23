import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { isAllowedAuthOrigin } from "@/server/auth/origin-guard";
import { getServerEnv } from "@/server/env";
import { ApiError } from "./api-error";
import { apiErrorResponse } from "./api-error-response";

/**
 * Enforces the same Origin/Referer allowlist as the auth boundary for custom
 * mutation routes. Returns a ready error response when the request is rejected.
 */
export function guardMutationOrigin(request: Request, requestId: string): Response | null {
  const env = getServerEnv();
  const allowed = isAllowedAuthOrigin({
    method: request.method,
    origin: request.headers.get("origin"),
    referer: request.headers.get("referer"),
    allowedOrigins: [env.NEXT_PUBLIC_APP_URL],
  });
  if (allowed) return null;

  return apiErrorResponse(
    new ApiError({
      status: 403,
      code: API_ERROR_CODES.invalidOrigin,
      message: API_ERROR_MESSAGES.invalidOrigin,
    }),
    requestId,
  );
}
