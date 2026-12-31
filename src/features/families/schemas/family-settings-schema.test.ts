import { describe, expect, it } from "vitest";
import { familySettingsSchema } from "./family-settings-schema";

describe("familySettingsSchema", () => {
  it("trims name and timezone and validates an IANA timezone", () => {
    const parsed = familySettingsSchema.safeParse({
      name: "  ครอบครัวทดสอบ  ",
      timezone: " Asia/Bangkok ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ name: "ครอบครัวทดสอบ", timezone: "Asia/Bangkok" });
    }
  });

  it("rejects empty or too-long names and invalid timezones with Thai copy", () => {
    const empty = familySettingsSchema.safeParse({ name: " ", timezone: "Asia/Bangkok" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]).toMatchObject({
        path: ["name"],
        message: "กรุณากรอกชื่อครอบครัว",
      });
    }

    const longName = familySettingsSchema.safeParse({
      name: "ก".repeat(101),
      timezone: "UTC",
    });
    expect(longName.success).toBe(false);
    if (!longName.success) {
      expect(longName.error.issues[0]?.message).toBe("ชื่อครอบครัวต้องไม่เกิน 100 ตัวอักษร");
    }

    const badTimezone = familySettingsSchema.safeParse({
      name: "ครอบครัว",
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
