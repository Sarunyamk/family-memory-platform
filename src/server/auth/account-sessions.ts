import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_AUDIT_ACTIONS } from "@/domain/constants/auth";
import { evaluateSessionPolicy } from "@/domain/auth/session-policy";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";

export type AccountSessionView = {
  id: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
  rememberDevice: boolean;
  current: boolean;
};

const ACCOUNT_SESSION_SELECT = {
  id: true,
  createdAt: true,
  expiresAt: true,
  policy: {
    select: {
      rememberDevice: true,
      absoluteExpiresAt: true,
      idleExpiresAt: true,
      lastActivityAt: true,
    },
  },
} as const;

/**
 * Lists the caller's currently usable sessions (idle/absolute policy still
 * active) without ever selecting or returning the session token.
 */
export async function listOwnAccountSessions(params: {
  db: PrismaClient;
  userId: string;
  currentSessionId: string;
  now?: Date;
}): Promise<{ sessions: AccountSessionView[] }> {
  const now = params.now ?? new Date();
  const rows = await params.db.session.findMany({
    where: { userId: params.userId },
    select: ACCOUNT_SESSION_SELECT,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  const sessions: AccountSessionView[] = [];
  for (const row of rows) {
    if (row.policy) {
      if (!evaluateSessionPolicy(row.policy, now).active) continue;
    } else if (row.expiresAt.getTime() <= now.getTime()) {
      continue;
    }
    sessions.push({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      expiresAt: (row.policy?.absoluteExpiresAt ?? row.expiresAt).toISOString(),
      lastUsedAt: row.policy?.lastActivityAt.toISOString() ?? null,
      rememberDevice: row.policy?.rememberDevice ?? false,
      current: row.id === params.currentSessionId,
    });
  }
  return { sessions };
}

/**
 * Revokes one session owned by the caller. Foreign or unknown ids (including an
 * already-revoked own session) resolve to the generic 404 and never touch
 * another user's row.
 */
export async function revokeOwnAccountSession(params: {
  db: PrismaClient;
  userId: string;
  sessionId: string;
  actorRoleSummary?: string | null;
  requestId: string;
}): Promise<{ sessionId: string }> {
  const { db, userId, sessionId, actorRoleSummary, requestId } = params;
  if (!isUuid(sessionId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const deleted = await tx.session.deleteMany({ where: { id: sessionId, userId } });
    if (deleted.count === 0) throw notFoundOrNoAccessError();
    await writeAuditEvent(tx, {
      action: AUTH_AUDIT_ACTIONS.accountSessionRevoke,
      actorUserId: userId,
      actorRoleSummary: actorRoleSummary ?? "user",
      targetType: "session",
      targetId: sessionId,
      outcome: "success",
      requestId,
      changeSummary: { source: "self_service" },
    });
    return { sessionId };
  }, DB_TRANSACTION_OPTIONS);
}
