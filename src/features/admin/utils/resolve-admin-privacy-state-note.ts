import type { PrivacyRequestState } from "@/domain/constants/privacy";
import { ADMIN_PRIVACY_REQUESTS_CONTENT } from "../constants/admin-privacy-requests-content";

export function resolveAdminPrivacyStateNote(state: PrivacyRequestState): string {
  if (state === "received") return ADMIN_PRIVACY_REQUESTS_CONTENT.receivedStateNote;
  if (state === "triage") return ADMIN_PRIVACY_REQUESTS_CONTENT.triageStateNote;
  if (state === "awaiting_requester") return ADMIN_PRIVACY_REQUESTS_CONTENT.awaitingStateNote;
  if (state === "in_progress") return ADMIN_PRIVACY_REQUESTS_CONTENT.inProgressStateNote;
  return ADMIN_PRIVACY_REQUESTS_CONTENT.closedStateNote;
}
