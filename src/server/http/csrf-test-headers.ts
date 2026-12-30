import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "@/lib/constants/auth";

export const TEST_CSRF_TOKEN = "test-csrf-token-0123456789abcdef0123456789abcdef";

/**
 * Test-only helper for DB integration suites that call route handlers directly
 * (bypassing the proxy that issues the browser CSRF cookie).
 */
export function applyTestCsrfHeaders(headers: Headers, method: string): void {
  const upper = method.toUpperCase();
  if (upper === "GET" || upper === "HEAD" || upper === "OPTIONS") return;
  const existingCookie = headers.get("cookie");
  headers.set(
    "cookie",
    existingCookie
      ? `${existingCookie}; ${CSRF_COOKIE_NAME}=${TEST_CSRF_TOKEN}`
      : `${CSRF_COOKIE_NAME}=${TEST_CSRF_TOKEN}`,
  );
  headers.set(CSRF_HEADER_NAME, TEST_CSRF_TOKEN);
}
