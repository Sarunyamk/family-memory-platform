import { describe, expect, it } from "vitest";
import { adminCreateUserSchema } from "./admin-create-user-schema";

describe("adminCreateUserSchema", () => {
  it("accepts trimmed valid usernames", () => {
    expect(adminCreateUserSchema.safeParse({ username: "  somchai_1 " }).success).toBe(true);
  });

  it("rejects empty, short, long, or disallowed usernames", () => {
    for (const username of ["", "ab", "a".repeat(31), "ชื่อไทย", "bad name", "a-b"]) {
      expect(adminCreateUserSchema.safeParse({ username }).success).toBe(false);
    }
  });
});
