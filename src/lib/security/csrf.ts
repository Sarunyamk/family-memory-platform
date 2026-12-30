import { randomBytes, timingSafeEqual } from "node:crypto";
import { CSRF_COOKIE_NAME } from "@/lib/constants/auth";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const CSRF_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

/** Generates a 256-bit URL-safe CSRF token (43 characters). */
export function generateCsrfToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isValidCsrfTokenFormat(token: string | null | undefined): token is string {
  return typeof token === "string" && CSRF_TOKEN_PATTERN.test(token);
}

/** Reuses a valid browser CSRF cookie value or mints a fresh token. */
export function resolveCsrfTokenForCookie(existing: string | null | undefined): string {
  return isValidCsrfTokenFormat(existing) ? existing : generateCsrfToken();
}

export function parseCookieValue(
  cookieHeader: string | null | undefined,
  name: string,
): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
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

export function csrfTokensMatch(
  cookieToken: string | null | undefined,
  headerToken: string | null | undefined,
): boolean {
  if (!isValidCsrfTokenFormat(cookieToken) || !isValidCsrfTokenFormat(headerToken)) {
    return false;
  }
  const cookieBuffer = Buffer.from(cookieToken, "utf8");
  const headerBuffer = Buffer.from(headerToken, "utf8");
  return cookieBuffer.length === headerBuffer.length && timingSafeEqual(cookieBuffer, headerBuffer);
}

export type CsrfRequestInput = {
  method: string;
  cookieHeader: string | null;
  headerToken: string | null;
};

/**
 * Double-submit CSRF validation: unsafe methods must echo the readable
 * `or_csrf` cookie value in the `X-CSRF-Token` request header.
 */
export function isAllowedCsrfRequest(input: CsrfRequestInput): boolean {
  if (SAFE_METHODS.has(input.method.toUpperCase())) return true;
  const cookieToken = parseCookieValue(input.cookieHeader, CSRF_COOKIE_NAME);
  return csrfTokensMatch(cookieToken, input.headerToken);
}

export function buildCsrfCookieOptions(isHttps: boolean): {
  httpOnly: false;
  sameSite: "lax";
  secure: boolean;
  path: "/";
} {
  return { httpOnly: false, sameSite: "lax", secure: isHttps, path: "/" };
}
