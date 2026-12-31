import type { InvitationDisplayStatus } from "@/lib/constants/invitations";

const KNOWN_STATUSES = new Set<InvitationDisplayStatus>([
  "pending",
  "expired",
  "accepted",
  "declined",
  "revoked",
]);

/** Treats pending invitations past expiresAt as expired for display/actions. */
export function resolveInvitationStatus(
  input: { status: string; expiresAt: string },
  now: Date = new Date(),
): InvitationDisplayStatus {
  if (input.status === "pending" && new Date(input.expiresAt).getTime() <= now.getTime()) {
    return "expired";
  }
  if (KNOWN_STATUSES.has(input.status as InvitationDisplayStatus)) {
    return input.status as InvitationDisplayStatus;
  }
  return "expired";
}
