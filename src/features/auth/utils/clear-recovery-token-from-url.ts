import { AUTH_ROUTES } from "../constants/auth-routes";

/** Removes a consumed recovery token from history without a server navigation. */
export function clearRecoveryTokenFromUrl(): void {
  if (typeof window === "undefined") return;
  window.history.replaceState(null, "", AUTH_ROUTES.recovery);
}
