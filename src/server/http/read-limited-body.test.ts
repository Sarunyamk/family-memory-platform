import { describe, expect, it } from "vitest";
import { readLimitedTextBody } from "./read-limited-body";

describe("readLimitedTextBody", () => {
  it("reads bodies within the byte limit", async () => {
    const request = new Request("http://localhost/x", { method: "POST", body: "สวัสดี" });
    await expect(readLimitedTextBody(request, 64)).resolves.toBe("สวัสดี");
  });

  it("returns null and stops reading when the byte cap is exceeded", async () => {
    const request = new Request("http://localhost/x", {
      method: "POST",
      body: "x".repeat(65),
    });
    await expect(readLimitedTextBody(request, 64)).resolves.toBeNull();
  });

  it("returns an empty string when there is no body", async () => {
    const request = new Request("http://localhost/x", { method: "POST" });
    await expect(readLimitedTextBody(request, 64)).resolves.toBe("");
  });
});
