import { randomUUID } from "node:crypto";
import { validatePassphrase, validatePassphraseFormat } from "@/domain/auth/passphrase";
import { AUTH_BASE_PATH, AUTH_SIGN_UP_PATH_PREFIX, CSRF_HEADER_NAME } from "@/lib/constants/auth";
import { isAllowedCsrfRequest } from "@/lib/security/csrf";
import { getPrisma } from "@/server/db/prisma";
import { getServerEnv } from "@/server/env";
import {
  invalidCredentialsError,
  rateLimitedError,
  validationFailedError,
} from "@/server/http/api-errors";
import { setAccessLogActorId } from "@/server/http/access-log-context";
import { apiErrorResponse } from "@/server/http/api-error-response";
import { normalizeAuthErrorResponse } from "./auth-error-envelope";
import { getAuth } from "./config";
import {
  checkLoginAccountRateLimit,
  clearLoginAccountFailures,
  recordLoginAccountFailure,
} from "./login-rate-limit";
import {
  invalidCsrfResponse,
  invalidOriginResponse,
  isAllowedAuthOrigin,
  publicSignUpDisabledResponse,
} from "./origin-guard";
import { enforceSessionPolicy } from "./session-policy-store";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readSignInUsername(request: Request): Promise<string | null> {
  if (request.method !== "POST") return null;
  const url = new URL(request.url);
  if (url.pathname !== `${AUTH_BASE_PATH}/sign-in/username`) return null;
  try {
    const body = await request.clone().json();
    if (!isRecord(body) || typeof body.username !== "string") return null;
    return body.username;
  } catch {
    return null;
  }
}

/**
 * Enforces the English-only passphrase policy at the auth HTTP boundary:
 * sign-in uses format checks with the generic 401, while change-password
 * applies the full new-passphrase policy with field validation errors.
 */
async function rejectNonPolicyPassphrase(
  request: Request,
  requestId: string,
): Promise<Response | null> {
  if (request.method !== "POST") return null;
  const url = new URL(request.url);
  const isSignIn = url.pathname === `${AUTH_BASE_PATH}/sign-in/username`;
  const isChangePassword = url.pathname === `${AUTH_BASE_PATH}/change-password`;
  if (!isSignIn && !isChangePassword) return null;

  let body: unknown;
  try {
    body = await request.clone().json();
  } catch {
    return null;
  }
  if (!isRecord(body)) return null;

  if (isSignIn) {
    const password = body.password;
    if (password === undefined) return null;
    return validatePassphraseFormat(password).ok
      ? null
      : apiErrorResponse(invalidCredentialsError(), requestId);
  }

  const newPassword = body.newPassword;
  if (newPassword === undefined) return null;
  const validation = validatePassphrase(newPassword);
  if (validation.ok) return null;
  return apiErrorResponse(
    validationFailedError([{ field: "newPassword", code: validation.code }]),
    requestId,
  );
}

export async function handleAuthRequest(
  request: Request,
  requestId: string = randomUUID(),
): Promise<Response> {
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

  const csrfAllowed = isAllowedCsrfRequest({
    method: request.method,
    cookieHeader: request.headers.get("cookie"),
    headerToken: request.headers.get(CSRF_HEADER_NAME),
  });
  if (!csrfAllowed) return invalidCsrfResponse(requestId);

  const db = getPrisma();
  const signInUsername = await readSignInUsername(request);
  const accountRateLimitParams = signInUsername
    ? { username: signInUsername, secret: env.BETTER_AUTH_SECRET }
    : null;

  if (accountRateLimitParams) {
    const status = await checkLoginAccountRateLimit(db, accountRateLimitParams);
    if (status.limited) {
      return apiErrorResponse(rateLimitedError(status.retryAfterSeconds), requestId);
    }
  }

  const passphraseRejection = await rejectNonPolicyPassphrase(request, requestId);
  if (passphraseRejection) {
    if (accountRateLimitParams) {
      await recordLoginAccountFailure(db, accountRateLimitParams);
    }
    return passphraseRejection;
  }

  const auth = getAuth();

  if (request.headers.get("cookie")) {
    try {
      const current = await auth.api.getSession({ headers: request.headers });
      const sessionId = current?.session?.id;
      if (sessionId) {
        // Enforce idle/absolute policy before auth handlers read the session.
        await enforceSessionPolicy(db, sessionId);
        const sessionUserId = current?.user?.id;
        if (sessionUserId) setAccessLogActorId(sessionUserId);
      }
    } catch {
      // Malformed/expired cookies should be handled by Better Auth itself.
    }
  }

  const response = await auth.handler(request);
  if (accountRateLimitParams) {
    if (response.status === 401) {
      await recordLoginAccountFailure(db, accountRateLimitParams);
    } else if (response.ok) {
      await clearLoginAccountFailures(db, accountRateLimitParams);
    }
  }
  return normalizeAuthErrorResponse(response, requestId);
}
