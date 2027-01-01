import type { PrivacyRequestState } from "@/domain/constants/privacy";
import { FAMILY_PRIVACY_REQUESTS_CONTENT } from "../constants/family-privacy-requests-content";

export function resolveFamilyPrivacyStateNote(state: PrivacyRequestState): string {
  if (state === "received") return FAMILY_PRIVACY_REQUESTS_CONTENT.receivedStateNote;
  if (state === "triage") return FAMILY_PRIVACY_REQUESTS_CONTENT.triageStateNote;
  if (state === "awaiting_requester") {
    return FAMILY_PRIVACY_REQUESTS_CONTENT.awaitingRequesterNote;
  }
  if (state === "in_progress") return FAMILY_PRIVACY_REQUESTS_CONTENT.inProgressStateNote;
  return FAMILY_PRIVACY_REQUESTS_CONTENT.closedStateNote;
}
