import type { PrismaClient, User } from "@/generated/prisma/client";
import { isFreshSession } from "@/domain/auth/session-policy";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import { reauthRequiredError, unauthenticatedError } from "@/server/http/api-errors";
import { setAccessLogActorId } from "@/server/http/access-log-context";
import { guardMutationUserRateLimit } from "@/server/rate-limit/mutation-rate-limit";
import { getAuth } from "./config";
import { enforceSessionPolicy } from "./session-policy-store";

export type AuthenticatedUserSession = {
  user: User;
  session: {
    id: string;
    createdAt: Date;
    expiresAt: Date;
  };
};

export type RequireSessionOptions = {
  /** Read-like POST routes (media access URL) use their own dedicated bucket. */
  skipMutationRateLimit?: boolean;
};

export async function getCurrentUserSessionFromHeaders(
  headers: Headers,
  db: PrismaClient = getPrisma(),
): Promise<AuthenticatedUserSession | null> {
  const auth = getAuth();
  const current = await auth.api.getSession({ headers });
  const session = current?.session;
  if (!session) return null;

  const status = await enforceSessionPolicy(db, session.id);
  if (!status.active) return null;

  const user = await db.user.findUnique({ where: { id: session.userId } });
  if (!user || user.status !== "active") return null;

  setAccessLogActorId(user.id);

  return {
    user,
    session: {
      id: session.id,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    },
  };
}

/**
 * Resolves the current session cookie, enforces idle/absolute policy, and
 * requires an Active account. Returns null for any unusable session.
 */
export async function getCurrentUserSession(
  request: Request,
  db: PrismaClient = getPrisma(),
): Promise<AuthenticatedUserSession | null> {
  return getCurrentUserSessionFromHeaders(request.headers, db);
}

export async function requireCurrentUserSession(
  request: Request,
  db: PrismaClient = getPrisma(),
  options: RequireSessionOptions = {},
): Promise<AuthenticatedUserSession> {
  const current = await getCurrentUserSession(request, db);
  if (!current) throw unauthenticatedError();
  if (options.skipMutationRateLimit !== true) {
    await guardMutationUserRateLimit(request, db, current.user.id);
  }
  return current;
}

/**
 * Requires a recent session-issued authentication (within the reauth window).
 * Until the dedicated reauth endpoint exists, a fresh sign-in session is the
 * reauthentication signal.
 */
export async function requireFreshUserSession(
  request: Request,
  db: PrismaClient = getPrisma(),
): Promise<AuthenticatedUserSession> {
  const current = await requireCurrentUserSession(request, db);
  if (!isFreshSession(current.session.createdAt, new Date(), AUTH_POLICY.reauthWindowSeconds)) {
    throw reauthRequiredError();
  }
  return current;
}
