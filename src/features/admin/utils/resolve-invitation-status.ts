import type { AdminInvitationStatus } from "../types";

const KNOWN_STATUSES = new Set<AdminInvitationStatus>([
  "pending",
  "expired",
  "accepted",
  "declined",
  "revoked",
]);

/** Treats pending invitations past expiresAt as expired for admin display/actions. */
export function resolveAdminInvitationStatus(
  input: { status: string; expiresAt: string },
  now: Date = new Date(),
): AdminInvitationStatus {
  if (input.status === "pending" && new Date(input.expiresAt).getTime() <= now.getTime()) {
    return "expired";
  }
  if (KNOWN_STATUSES.has(input.status as AdminInvitationStatus)) {
    return input.status as AdminInvitationStatus;
  }
  return "expired";
}
