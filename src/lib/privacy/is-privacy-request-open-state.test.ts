import { describe, expect, it } from "vitest";
import { isPrivacyRequestOpenState } from "./is-privacy-request-open-state";

describe("isPrivacyRequestOpenState", () => {
  it("treats received, triage, awaiting_requester, and in_progress as open", () => {
    expect(isPrivacyRequestOpenState("received")).toBe(true);
    expect(isPrivacyRequestOpenState("triage")).toBe(true);
    expect(isPrivacyRequestOpenState("awaiting_requester")).toBe(true);
    expect(isPrivacyRequestOpenState("in_progress")).toBe(true);
  });

  it("treats resolved, rejected, and withdrawn as closed", () => {
    expect(isPrivacyRequestOpenState("resolved")).toBe(false);
    expect(isPrivacyRequestOpenState("rejected")).toBe(false);
    expect(isPrivacyRequestOpenState("withdrawn")).toBe(false);
  });
});
