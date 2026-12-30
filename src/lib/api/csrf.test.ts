import { afterEach, describe, expect, it, vi } from "vitest";
import { readCsrfTokenFromCookieString, withCsrfHeader } from "./csrf";

afterEach(() => {
  vi.unstubAllGlobals();
});

const TOKEN = "a".repeat(43);

describe("client csrf helper", () => {
  it("reads only a well-formed or_csrf cookie", () => {
    expect(readCsrfTokenFromCookieString(`other=1; or_csrf=${TOKEN}`)).toBe(TOKEN);
    expect(readCsrfTokenFromCookieString("or_csrf=invalid")).toBeNull();
    expect(readCsrfTokenFromCookieString("")).toBeNull();
  });

  it("adds X-CSRF-Token in the browser and leaves headers unchanged without a token", () => {
    vi.stubGlobal("document", { cookie: `or_csrf=${TOKEN}` });
    expect(withCsrfHeader({ accept: "application/json" })).toEqual({
      accept: "application/json",
      "X-CSRF-Token": TOKEN,
    });

    vi.stubGlobal("document", { cookie: "or_csrf=invalid" });
    expect(withCsrfHeader({ accept: "application/json" })).toEqual({ accept: "application/json" });
  });
});
