import { describe, expect, it } from "vitest";
import { groupFormSchema } from "./group-form-schema";

describe("groupFormSchema", () => {
  it("trims name and description and allows an empty description", () => {
    const parsed = groupFormSchema.safeParse({
      name: "  กลุ่มญาติผู้ใหญ่  ",
      description: "  พูดคุยเรื่องสุขภาพ  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        name: "กลุ่มญาติผู้ใหญ่",
        description: "พูดคุยเรื่องสุขภาพ",
      });
    }
    const withoutDescription = groupFormSchema.safeParse({ name: "กลุ่มทั่วไป", description: "" });
    expect(withoutDescription.success).toBe(true);
  });

  it("rejects an empty or too-long name and a too-long description with Thai copy", () => {
    const empty = groupFormSchema.safeParse({ name: "   ", description: "" });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]).toMatchObject({
        path: ["name"],
        message: "กรุณากรอกชื่อกลุ่ม",
      });
    }

    const longName = groupFormSchema.safeParse({ name: "ก".repeat(101), description: "" });
    expect(longName.success).toBe(false);
    if (!longName.success) {
      expect(longName.error.issues[0]?.message).toBe("ชื่อกลุ่มต้องไม่เกิน 100 ตัวอักษร");
    }

    const longDescription = groupFormSchema.safeParse({
      name: "กลุ่ม",
      description: "ข".repeat(501),
    });
    expect(longDescription.success).toBe(false);
    if (!longDescription.success) {
      expect(longDescription.error.issues[0]).toMatchObject({
        path: ["description"],
        message: "คำอธิบายกลุ่มต้องไม่เกิน 500 ตัวอักษร",
      });
    }
  });
});
