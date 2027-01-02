import { describe, expect, it } from "vitest";
import { familyCreationSchema } from "./family-creation-schema";

describe("familyCreationSchema", () => {
  it("trims name and timezone and accepts an IANA timezone", () => {
    const parsed = familyCreationSchema.safeParse({
      name: "  ครอบครัวบ้านสวน  ",
      timezone: " Asia/Bangkok ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ name: "ครอบครัวบ้านสวน", timezone: "Asia/Bangkok" });
    }
  });

  it("rejects empty name and invalid timezone with Thai copy", () => {
    const empty = familyCreationSchema.safeParse({ name: " ", timezone: "Asia/Bangkok" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]).toMatchObject({
        path: ["name"],
        message: "กรุณากรอกชื่อครอบครัว",
      });
    }

    const badTimezone = familyCreationSchema.safeParse({
      name: "ครอบครัวบ้านสวน",
      timezone: "Mars/Olympus",
    });
    expect(badTimezone.success).toBe(false);
    if (!badTimezone.success) {
      expect(badTimezone.error.issues[0]).toMatchObject({
        path: ["timezone"],
        message: "เขตเวลาไม่ถูกต้อง กรุณาใช้รหัส IANA เช่น Asia/Bangkok",
      });
    }
  });
});
