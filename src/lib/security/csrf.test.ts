import { describe, expect, it } from "vitest";
import {
  buildCsrfCookieOptions,
  csrfTokensMatch,
  generateCsrfToken,
  isAllowedCsrfRequest,
  isValidCsrfTokenFormat,
  parseCookieValue,
  resolveCsrfTokenForCookie,
} from "./csrf";

const TOKEN_A = "a".repeat(43);
const TOKEN_B = "b".repeat(43);

describe("csrf token helpers", () => {
  it("generates url-safe 256-bit tokens and validates their format", () => {
    const token = generateCsrfToken();
    expect(isValidCsrfTokenFormat(token)).toBe(true);
    expect(token).not.toBe(generateCsrfToken());
    expect(isValidCsrfTokenFormat("short")).toBe(false);
    expect(isValidCsrfTokenFormat(`${"a".repeat(42)}!`)).toBe(false);
    expect(isValidCsrfTokenFormat(null)).toBe(false);
  });

  it("reuses a valid browser cookie token and replaces missing/invalid tokens", () => {
    expect(resolveCsrfTokenForCookie(TOKEN_A)).toBe(TOKEN_A);
    const replaced = resolveCsrfTokenForCookie("invalid");
    expect(replaced).not.toBe("invalid");
    expect(isValidCsrfTokenFormat(replaced)).toBe(true);
  });

  it("parses named cookies and decodes values safely", () => {
    expect(parseCookieValue(`a=1; or_csrf=${TOKEN_A}; b=2`, "or_csrf")).toBe(TOKEN_A);
    expect(parseCookieValue("or_csrf=abc%2Ddef", "or_csrf")).toBe("abc-def");
    expect(parseCookieValue("other=1", "or_csrf")).toBeNull();
  });

  it("requires matching cookie and header tokens for unsafe methods only", () => {
    expect(csrfTokensMatch(TOKEN_A, TOKEN_A)).toBe(true);
    expect(csrfTokensMatch(TOKEN_A, TOKEN_B)).toBe(false);
    expect(csrfTokensMatch(TOKEN_A, null)).toBe(false);

    expect(isAllowedCsrfRequest({ method: "GET", cookieHeader: null, headerToken: null })).toBe(
      true,
    );
    expect(
      isAllowedCsrfRequest({
        method: "POST",
        cookieHeader: `or_csrf=${TOKEN_A}`,
        headerToken: TOKEN_A,
      }),
    ).toBe(true);
    expect(
      isAllowedCsrfRequest({
        method: "PATCH",
        cookieHeader: `or_csrf=${TOKEN_A}`,
        headerToken: TOKEN_B,
      }),
    ).toBe(false);
    expect(
      isAllowedCsrfRequest({
        method: "DELETE",
        cookieHeader: `or_csrf=${TOKEN_A}`,
        headerToken: null,
      }),
    ).toBe(false);
    expect(
      isAllowedCsrfRequest({
        method: "POST",
        cookieHeader: "or_csrf=short",
        headerToken: "short",
      }),
    ).toBe(false);
  });

  it("builds readable SameSite=Lax cookie options with https-only Secure", () => {
    expect(buildCsrfCookieOptions(false)).toEqual({
      httpOnly: false,
      sameSite: "lax",
      secure: false,
      path: "/",
    });
    expect(buildCsrfCookieOptions(true)).toEqual({
      httpOnly: false,
      sameSite: "lax",
      secure: true,
      path: "/",
    });
  });
});
