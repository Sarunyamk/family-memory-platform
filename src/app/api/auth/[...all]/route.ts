import { randomUUID } from "node:crypto";
import { AUTH_BASE_PATH } from "@/lib/constants/auth";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { resolveAuthActionAuditEvent } from "@/server/auth/auth-action-audit";
import { getCurrentUserSessionFromHeaders } from "@/server/auth/current-session";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import { runApiRoute } from "@/server/http/run-api-route";
import { logServerError } from "@/server/observability/server-logger";
import {
  revokeBoardRoomConnectionsForSession,
  revokeBoardRoomConnectionsForUser,
} from "@/server/realtime/revoke-board-room-access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, () => handleAuthRequest(request, requestId));
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const pathname = new URL(request.url).pathname;
    const isSignOut = pathname === `${AUTH_BASE_PATH}/sign-out`;
    const isSingleSessionRevoke = pathname === `${AUTH_BASE_PATH}/revoke-session`;
    const isSessionRevoke =
      isSingleSessionRevoke || pathname === `${AUTH_BASE_PATH}/revoke-sessions`;
    const isPasswordChange = pathname === `${AUTH_BASE_PATH}/change-password`;
    const needsPreSession = isSignOut || isSessionRevoke || isPasswordChange;
    const preSession = needsPreSession
      ? await getCurrentUserSessionFromHeaders(request.headers).catch(() => null)
      : null;
    let singleSessionRevokeTargetId: string | null = null;
    if (preSession && isSingleSessionRevoke) {
      try {
        const body: unknown = await request.clone().json();
        const token =
          typeof body === "object" &&
          body !== null &&
          "token" in body &&
          typeof body.token === "string"
            ? body.token
            : null;
        if (token) {
          const target = await getPrisma().session.findFirst({
            where: { token, userId: preSession.user.id },
            select: { id: true },
          });
          singleSessionRevokeTargetId = target?.id ?? null;
        }
      } catch {
        singleSessionRevokeTargetId = null;
      }
    }
    const response = await handleAuthRequest(request, requestId);
    if (preSession && response.ok) {
      const auditEvent = resolveAuthActionAuditEvent({
        pathname,
        actorUserId: preSession.user.id,
        actorRoleSummary: preSession.user.platformRole ?? "user",
        sessionId: preSession.session.id,
        requestId,
        targetSessionId: singleSessionRevokeTargetId,
      });
      try {
        if (auditEvent) {
          await writeAuditEvent(getPrisma(), auditEvent);
        }
      } catch {
        logServerError("auth.action_audit_write_failed", {
          requestId,
          pathname,
          action: auditEvent?.action ?? null,
        });
      }
      if (isSignOut) {
        await revokeBoardRoomConnectionsForSession({
          db: getPrisma(),
          userId: preSession.user.id,
          sessionId: preSession.session.id,
          reason: "signed_out",
        });
      } else if (isSessionRevoke) {
        await revokeBoardRoomConnectionsForUser({
          db: getPrisma(),
          userId: preSession.user.id,
          reason: "sessions_revoked",
        });
      } else if (isPasswordChange) {
        await revokeBoardRoomConnectionsForUser({
          db: getPrisma(),
          userId: preSession.user.id,
          reason: "password_changed",
        });
      }
    }
    return response;
  });
}
