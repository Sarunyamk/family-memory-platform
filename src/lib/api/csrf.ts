import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "@/lib/constants/auth";

const CSRF_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

export function readCookieValueFromString(cookieString: string, name: string): string | null {
  for (const part of cookieString.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    const raw = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

export function readCsrfTokenFromCookieString(cookieString: string): string | null {
  const value = readCookieValueFromString(cookieString, CSRF_COOKIE_NAME);
  return value && CSRF_TOKEN_PATTERN.test(value) ? value : null;
}

/**
 * Adds `X-CSRF-Token` from the readable `or_csrf` cookie for same-origin
 * mutations. No-op outside the browser or when the cookie is absent/invalid.
 */
export function withCsrfHeader(headers: Record<string, string>): Record<string, string> {
  const token =
    typeof document === "undefined" ? null : readCsrfTokenFromCookieString(document.cookie);
  return token ? { ...headers, [CSRF_HEADER_NAME]: token } : { ...headers };
}
