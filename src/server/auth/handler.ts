import { randomUUID } from "node:crypto";
import { AUTH_SIGN_UP_PATH_PREFIX } from "@/lib/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import { getServerEnv } from "@/server/env";
import { normalizeAuthErrorResponse } from "./auth-error-envelope";
import { getAuth } from "./config";
import {
  invalidOriginResponse,
  isAllowedAuthOrigin,
  publicSignUpDisabledResponse,
} from "./origin-guard";
import { enforceSessionPolicy } from "./session-policy-store";

export async function handleAuthRequest(request: Request): Promise<Response> {
  const requestId = randomUUID();
  const url = new URL(request.url);

  // Public sign-up stays disabled; users are provisioned through invites/ops.
  if (url.pathname.startsWith(AUTH_SIGN_UP_PATH_PREFIX)) {
    return publicSignUpDisabledResponse(requestId);
  }

  const env = getServerEnv();
  const originAllowed = isAllowedAuthOrigin({
    method: request.method,
    origin: request.headers.get("origin"),
    referer: request.headers.get("referer"),
    allowedOrigins: [env.NEXT_PUBLIC_APP_URL],
  });
  if (!originAllowed) return invalidOriginResponse(requestId);

  const auth = getAuth();

  if (request.headers.get("cookie")) {
    try {
      const current = await auth.api.getSession({ headers: request.headers });
      const sessionId = current?.session?.id;
      if (sessionId) {
        // Enforce idle/absolute policy before auth handlers read the session.
        await enforceSessionPolicy(getPrisma(), sessionId);
      }
    } catch {
      // Malformed/expired cookies should be handled by Better Auth itself.
    }
  }

  const response = await auth.handler(request);
  return normalizeAuthErrorResponse(response, requestId);
}
