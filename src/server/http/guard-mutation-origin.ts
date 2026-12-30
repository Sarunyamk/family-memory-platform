import { CSRF_HEADER_NAME } from "@/lib/constants/auth";
import { isAllowedCsrfRequest } from "@/lib/security/csrf";
import {
  isAllowedAuthOrigin,
  invalidCsrfResponse,
  invalidOriginResponse,
} from "@/server/auth/origin-guard";
import { getServerEnv } from "@/server/env";

/**
 * Enforces the Origin/Referer allowlist and CSRF double-submit token for
 * custom mutation routes. Returns a ready error response when rejected.
 */
export function guardMutationOrigin(request: Request, requestId: string): Response | null {
  const env = getServerEnv();
  const allowed = isAllowedAuthOrigin({
    method: request.method,
    origin: request.headers.get("origin"),
    referer: request.headers.get("referer"),
    allowedOrigins: [env.NEXT_PUBLIC_APP_URL],
  });
  if (!allowed) return invalidOriginResponse(requestId);

  const csrfAllowed = isAllowedCsrfRequest({
    method: request.method,
    cookieHeader: request.headers.get("cookie"),
    headerToken: request.headers.get(CSRF_HEADER_NAME),
  });
  if (!csrfAllowed) return invalidCsrfResponse(requestId);
  return null;
}
