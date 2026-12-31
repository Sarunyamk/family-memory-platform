import { describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { RECOVERY_CODES_CONTENT } from "../constants/recovery-codes-content";
import { resolveIssueRecoveryCodesError } from "./resolve-issue-recovery-codes-error";

describe("resolveIssueRecoveryCodesError", () => {
  it("asks the user to sign in again when the session is not fresh enough", () => {
    expect(
      resolveIssueRecoveryCodesError({
        code: API_ERROR_CODES.reauthRequired,
        message: "reauth required",
      }),
    ).toEqual({
      kind: "reauth",
      title: RECOVERY_CODES_CONTENT.reauthErrorTitle,
      message: RECOVERY_CODES_CONTENT.reauthRequiredMessage,
    });
  });

  it("maps an expired session to the sign-in-again message", () => {
    expect(
      resolveIssueRecoveryCodesError({
        code: API_ERROR_CODES.unauthenticated,
        message: "unauthenticated",
      }),
    ).toEqual({
      kind: "unauthenticated",
      title: RECOVERY_CODES_CONTENT.sessionExpiredTitle,
      message: RECOVERY_CODES_CONTENT.sessionExpiredMessage,
    });
  });

  it("formats other failures with retry guidance from the API envelope", () => {
    const notice = resolveIssueRecoveryCodesError({
      code: API_ERROR_CODES.rateLimited,
      message: "มีคำขอมากเกินไป กรุณาลองใหม่ภายหลัง",
      retryAfterSeconds: 30,
    });
    expect(notice.kind).toBe("error");
    expect(notice.title).toBe(RECOVERY_CODES_CONTENT.issueErrorTitle);
    expect(notice.message).toContain("30");
  });
});
