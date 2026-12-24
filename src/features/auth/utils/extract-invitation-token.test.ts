import { describe, expect, it } from "vitest";
import { extractInvitationToken } from "./extract-invitation-token";

const TOKEN = "AbCdEfGhIjKlMnOp1234";

describe("extractInvitationToken", () => {
  it("accepts raw tokens and invite links", () => {
    expect(extractInvitationToken(TOKEN)).toBe(TOKEN);
    expect(extractInvitationToken(`  ${TOKEN}\n`)).toBe(TOKEN);
    expect(extractInvitationToken(`https://app.example/invite?token=${TOKEN}`)).toBe(TOKEN);
    expect(extractInvitationToken(`/invite?token=${TOKEN}`)).toBe(TOKEN);
    expect(extractInvitationToken(`https://app.example/invite/${TOKEN}`)).toBe(TOKEN);
  });

  it("rejects empty, short, or tokenless input", () => {
    expect(extractInvitationToken("")).toBeNull();
    expect(extractInvitationToken("   ")).toBeNull();
    expect(extractInvitationToken("too-short")).toBeNull();
    expect(extractInvitationToken("https://app.example/invite")).toBeNull();
    expect(extractInvitationToken("https://app.example/invite?token=short")).toBeNull();
    expect(extractInvitationToken("token with spaces 1234567890")).toBeNull();
  });
});
