import { describe, expect, it } from "vitest";
import { resolveAdminInvitationStatus } from "./resolve-invitation-status";

const now = new Date("2026-12-31T12:00:00.000Z");

describe("resolveAdminInvitationStatus", () => {
  it("maps pending invitations past expiresAt to expired", () => {
    expect(
      resolveAdminInvitationStatus(
        { status: "pending", expiresAt: "2026-12-31T11:59:59.000Z" },
        now,
      ),
    ).toBe("expired");
    expect(
      resolveAdminInvitationStatus(
        { status: "pending", expiresAt: "2026-12-31T12:00:01.000Z" },
        now,
      ),
    ).toBe("pending");
  });

  it("keeps terminal statuses as-is", () => {
    for (const status of ["accepted", "declined", "revoked", "expired"]) {
      expect(
        resolveAdminInvitationStatus({ status, expiresAt: "2027-01-01T00:00:00.000Z" }, now),
      ).toBe(status);
    }
  });
});
