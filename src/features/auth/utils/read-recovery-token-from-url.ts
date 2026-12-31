import { RECOVERY_TOKEN_QUERY_PARAM } from "../constants/auth-routes";

/** Reads the recovery token from the current URL on submit (never as a prop). */
export function readRecoveryTokenFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get(RECOVERY_TOKEN_QUERY_PARAM);
  return value && value.length > 0 ? value : null;
}
