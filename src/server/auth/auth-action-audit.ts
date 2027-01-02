import { AUTH_AUDIT_ACTIONS } from "@/domain/constants/auth";
import { AUTH_BASE_PATH } from "@/lib/constants/auth";
import type { AuditEventInput } from "@/server/audit/write-audit-event";

/**
 * Maps successful Better Auth security mutations to their audit event. Returns
 * null for paths we do not audit here (or that are handled by a dedicated
 * service transaction, such as DELETE /api/me/sessions/{id}).
 */
export function resolveAuthActionAuditEvent(params: {
  pathname: string;
  actorUserId: string;
  actorRoleSummary: string | null;
  sessionId: string;
  requestId: string;
  targetSessionId?: string | null;
}): AuditEventInput | null {
  const { pathname, actorUserId, actorRoleSummary, sessionId, requestId, targetSessionId } = params;
  const roleSummary = actorRoleSummary ?? "user";
  if (pathname === `${AUTH_BASE_PATH}/revoke-session`) {
    if (!targetSessionId) return null;
    return {
      action: AUTH_AUDIT_ACTIONS.accountSessionRevoke,
      actorUserId,
      actorRoleSummary: roleSummary,
      targetType: "session",
      targetId: targetSessionId,
      outcome: "success",
      requestId,
      changeSummary: { source: "self_service", scope: "single_token" },
    };
  }
  if (pathname === `${AUTH_BASE_PATH}/sign-out`) {
    return {
      action: AUTH_AUDIT_ACTIONS.accountSignOut,
      actorUserId,
      actorRoleSummary: roleSummary,
      targetType: "session",
      targetId: sessionId,
      outcome: "success",
      requestId,
      changeSummary: { source: "self_service" },
    };
  }
  if (pathname === `${AUTH_BASE_PATH}/revoke-sessions`) {
    return {
      action: AUTH_AUDIT_ACTIONS.accountSessionsRevokeAll,
      actorUserId,
      actorRoleSummary: roleSummary,
      targetType: "user",
      targetId: actorUserId,
      outcome: "success",
      requestId,
      changeSummary: { source: "self_service", scope: "all_sessions" },
    };
  }
  if (pathname === `${AUTH_BASE_PATH}/change-password`) {
    return {
      action: AUTH_AUDIT_ACTIONS.accountPasswordChange,
      actorUserId,
      actorRoleSummary: roleSummary,
      targetType: "user",
      targetId: actorUserId,
      outcome: "success",
      requestId,
      changeSummary: { source: "self_service" },
    };
  }
  return null;
}
