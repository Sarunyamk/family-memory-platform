import { describe, expect, it } from "vitest";
import { memberProfileFormSchema } from "./member-profile-form-schema";
import {
  EMPTY_MEMBER_PROFILE_FORM_VALUES,
  type MemberProfileFormValues,
} from "../utils/member-profile-form";

function validValues(overrides: Partial<MemberProfileFormValues> = {}): MemberProfileFormValues {
  return {
    ...EMPTY_MEMBER_PROFILE_FORM_VALUES,
    nickname: "สมปอง ใจดี",
    birthYear: "2505",
    birthMonth: "1",
    ...overrides,
  };
}

describe("memberProfileFormSchema", () => {
  it("accepts a known birth year and an explicit unknown birth year", () => {
    expect(memberProfileFormSchema.safeParse(validValues()).success).toBe(true);
    expect(
      memberProfileFormSchema.safeParse(validValues({ birthMode: "unknown", birthYear: "" }))
        .success,
    ).toBe(true);
    expect(
      memberProfileFormSchema.safeParse(validValues({ birthMode: "unknown", birthYear: "bad" }))
        .success,
    ).toBe(true);
  });

  it("requires nickname and a valid known birth year", () => {
    const missingName = memberProfileFormSchema.safeParse(validValues({ nickname: "   " }));
    expect(missingName.success).toBe(false);
    if (!missingName.success) {
      expect(missingName.error.issues[0]?.path).toEqual(["nickname"]);
      expect(missingName.error.issues[0]?.message).toBe("กรุณากรอกชื่อเล่น");
    }

    for (const birthYear of ["", "25.5", "25050", "ปี 2505"]) {
      const result = memberProfileFormSchema.safeParse(validValues({ birthYear }));
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0]?.path).toEqual(["birthYear"]);
    }
    const tooSmall = memberProfileFormSchema.safeParse(validValues({ birthYear: "0" }));
    expect(tooSmall.success).toBe(false);
    if (!tooSmall.success) {
      expect(tooSmall.error.issues[0]?.message).toBe("ปีเกิดต้องอยู่ระหว่าง 1 ถึง 9999 (พ.ศ.)");
    }
  });

  it("requires birth month for a known year and validates optional day/leap year", () => {
    const missingMonth = memberProfileFormSchema.safeParse(validValues({ birthMonth: "" }));
    expect(missingMonth.success).toBe(false);
    if (!missingMonth.success) {
      expect(missingMonth.error.issues[0]?.path).toEqual(["birthMonth"]);
      expect(missingMonth.error.issues[0]?.message).toBe("กรุณาเลือกเดือนเกิดเมื่อระบุปีเกิด");
    }
    expect(memberProfileFormSchema.safeParse(validValues({ birthMonth: "13" })).success).toBe(
      false,
    );
    expect(
      memberProfileFormSchema.safeParse(
        validValues({ birthYear: "2505", birthMonth: "2", birthDay: "30" }),
      ).success,
    ).toBe(false);
    expect(
      memberProfileFormSchema.safeParse(
        validValues({ birthYear: "2543", birthMonth: "2", birthDay: "29" }),
      ).success,
    ).toBe(true);
    expect(
      memberProfileFormSchema.safeParse(
        validValues({ birthYear: "2544", birthMonth: "2", birthDay: "29" }),
      ).success,
    ).toBe(false);
    expect(
      memberProfileFormSchema.safeParse(
        validValues({ birthMode: "unknown", birthMonth: "99", birthDay: "99" }),
      ).success,
    ).toBe(true);
  });

  it("validates death year format and rejects death before birth", () => {
    expect(memberProfileFormSchema.safeParse(validValues({ deathYear: "" })).success).toBe(true);
    expect(memberProfileFormSchema.safeParse(validValues({ deathYear: "2550" })).success).toBe(
      true,
    );
    expect(memberProfileFormSchema.safeParse(validValues({ deathYear: "2504" })).success).toBe(
      false,
    );
    const before = memberProfileFormSchema.safeParse(
      validValues({ birthYear: "2505", deathYear: "2504" }),
    );
    if (!before.success) {
      expect(before.error.issues[0]?.path).toEqual(["deathYear"]);
      expect(before.error.issues[0]?.message).toBe("ปีเสียชีวิตต้องไม่ก่อนปีเกิด");
    }
    for (const deathYear of ["abc", "0", "10000"]) {
      expect(memberProfileFormSchema.safeParse(validValues({ deathYear })).success).toBe(false);
    }
    // Death year is not compared when the birth year is explicitly unknown.
    expect(
      memberProfileFormSchema.safeParse(
        validValues({ birthMode: "unknown", birthYear: "", deathYear: "2490" }),
      ).success,
    ).toBe(true);
  });

  it("validates optional life book color as #RRGGBB", () => {
    expect(memberProfileFormSchema.safeParse(validValues({ lifeBookColor: "" })).success).toBe(
      true,
    );
    expect(
      memberProfileFormSchema.safeParse(validValues({ lifeBookColor: "#A1B2C3" })).success,
    ).toBe(true);
    expect(
      memberProfileFormSchema.safeParse(validValues({ lifeBookColor: "A1B2C3" })).success,
    ).toBe(true);
    for (const lifeBookColor of ["#abc", "rgb(1,2,3)", "#12345g", "blue"]) {
      const result = memberProfileFormSchema.safeParse(validValues({ lifeBookColor }));
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(["lifeBookColor"]);
        expect(result.error.issues[0]?.message).toBe(
          "รหัสสีต้องเป็น hex 6 หลัก รูปแบบ #RRGGBB (หรือเว้นว่างเพื่อใช้สีอัตโนมัติ)",
        );
      }
    }
  });

  it("enforces optional field length limits", () => {
    expect(memberProfileFormSchema.safeParse(validValues({ bio: "ก".repeat(1000) })).success).toBe(
      true,
    );
    const tooLongBio = memberProfileFormSchema.safeParse(validValues({ bio: "ก".repeat(1001) }));
    expect(tooLongBio.success).toBe(false);
    if (!tooLongBio.success) {
      expect(tooLongBio.error.issues[0]?.path).toEqual(["bio"]);
      expect(tooLongBio.error.issues[0]?.message).toBe("ประวัติย่อต้องไม่เกิน 1000 ตัวอักษร");
    }
    expect(
      memberProfileFormSchema.safeParse(validValues({ nickname: "ก".repeat(81) })).success,
    ).toBe(false);
  });
});
