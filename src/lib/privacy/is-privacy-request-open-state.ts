import { PRIVACY_REQUEST_OPEN_STATES, type PrivacyRequestState } from "@/domain/constants/privacy";

export function isPrivacyRequestOpenState(state: PrivacyRequestState): boolean {
  return (PRIVACY_REQUEST_OPEN_STATES as readonly string[]).includes(state);
}
