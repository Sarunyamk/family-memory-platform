import { describe, expect, it } from "vitest";
import { resolveAuthActionAuditEvent } from "./auth-action-audit";

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_ID = "22222222-2222-4222-8222-222222222222";
const REQUEST_ID = "request-1";

describe("resolveAuthActionAuditEvent", () => {
  it("maps successful sign-out to an account_sign_out session event", () => {
    expect(
      resolveAuthActionAuditEvent({
        pathname: "/api/auth/sign-out",
        actorUserId: ACTOR_ID,
        actorRoleSummary: null,
        sessionId: SESSION_ID,
        requestId: REQUEST_ID,
      }),
    ).toEqual({
      action: "account_sign_out",
      actorUserId: ACTOR_ID,
      actorRoleSummary: "user",
      targetType: "session",
      targetId: SESSION_ID,
      outcome: "success",
      requestId: REQUEST_ID,
      changeSummary: { source: "self_service" },
    });
  });

  it("maps revoke-sessions and change-password to user-targeted audit events", () => {
    expect(
      resolveAuthActionAuditEvent({
        pathname: "/api/auth/revoke-sessions",
        actorUserId: ACTOR_ID,
        actorRoleSummary: "platform_super_admin",
        sessionId: SESSION_ID,
        requestId: "request-2",
      }),
    ).toMatchObject({
      action: "account_sessions_revoke_all",
      actorRoleSummary: "platform_super_admin",
      targetType: "user",
      targetId: ACTOR_ID,
      outcome: "success",
      changeSummary: { source: "self_service", scope: "all_sessions" },
    });
    expect(
      resolveAuthActionAuditEvent({
        pathname: "/api/auth/change-password",
        actorUserId: ACTOR_ID,
        actorRoleSummary: "user",
        sessionId: SESSION_ID,
        requestId: "request-3",
      }),
    ).toMatchObject({
      action: "account_password_change",
      targetType: "user",
      targetId: ACTOR_ID,
      outcome: "success",
      changeSummary: { source: "self_service" },
    });
  });

  it("maps revoke-session only when the target session was resolved for the actor", () => {
    const targetSessionId = "33333333-3333-4333-8333-333333333333";
    expect(
      resolveAuthActionAuditEvent({
        pathname: "/api/auth/revoke-session",
        actorUserId: ACTOR_ID,
        actorRoleSummary: "user",
        sessionId: SESSION_ID,
        requestId: "request-revoke-one",
        targetSessionId,
      }),
    ).toEqual({
      action: "account_session_revoke",
      actorUserId: ACTOR_ID,
      actorRoleSummary: "user",
      targetType: "session",
      targetId: targetSessionId,
      outcome: "success",
      requestId: "request-revoke-one",
      changeSummary: { source: "self_service", scope: "single_token" },
    });
    expect(
      resolveAuthActionAuditEvent({
        pathname: "/api/auth/revoke-session",
        actorUserId: ACTOR_ID,
        actorRoleSummary: "user",
        sessionId: SESSION_ID,
        requestId: "request-revoke-missing",
      }),
    ).toBeNull();
  });

  it("returns null for paths without a dedicated route audit mapping", () => {
    expect(
      resolveAuthActionAuditEvent({
        pathname: "/api/auth/sign-in/username",
        actorUserId: ACTOR_ID,
        actorRoleSummary: "user",
        sessionId: SESSION_ID,
        requestId: REQUEST_ID,
      }),
    ).toBeNull();
  });

  it("never places secrets or tokens in the audit payload", () => {
    const payload = JSON.stringify(
      resolveAuthActionAuditEvent({
        pathname: "/api/auth/change-password",
        actorUserId: ACTOR_ID,
        actorRoleSummary: "user",
        sessionId: SESSION_ID,
        requestId: REQUEST_ID,
      }),
    );
    expect(payload).not.toContain("currentPassword");
    expect(payload).not.toContain("newPassword");
    expect(payload).not.toContain("passphrase");
    expect(payload).not.toContain("token");
  });
});
