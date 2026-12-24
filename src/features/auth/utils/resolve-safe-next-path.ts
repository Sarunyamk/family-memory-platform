import { AUTH_ROUTES } from "../constants/auth-routes";

const SAFE_BASE_ORIGIN = "http://local.invalid";

/**
 * Only same-origin relative paths are valid post-login destinations. Rejects
 * absolute URLs, protocol-relative URLs, backslashes, control characters,
 * API routes, and the login route itself (to prevent redirect loops).
 */
export function resolveSafeNextPath(raw: string | null | undefined): string {
  const value = raw?.trim();
  if (!value) return AUTH_ROUTES.home;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return AUTH_ROUTES.home;
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) return AUTH_ROUTES.home;

  try {
    const parsed = new URL(value, SAFE_BASE_ORIGIN);
    if (parsed.origin !== SAFE_BASE_ORIGIN) return AUTH_ROUTES.home;
    if (parsed.pathname === AUTH_ROUTES.login) return AUTH_ROUTES.home;
    if (parsed.pathname.startsWith("/api/")) return AUTH_ROUTES.home;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return AUTH_ROUTES.home;
  }
}
