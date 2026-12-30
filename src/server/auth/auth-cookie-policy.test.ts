import { describe, expect, it } from "vitest";
import { resolveAuthCookiePolicy } from "./auth-cookie-policy";

describe("auth cookie policy", () => {
  it("marks cookies Secure + __Secure prefix capable on https app URLs", () => {
    expect(resolveAuthCookiePolicy("https://app.example")).toEqual({
      useSecureCookies: true,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        path: "/",
      },
    });
  });

  it("keeps local http development cookies inspectable without Secure", () => {
    expect(resolveAuthCookiePolicy("http://localhost:3000")).toEqual({
      useSecureCookies: false,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        path: "/",
      },
    });
  });
});
