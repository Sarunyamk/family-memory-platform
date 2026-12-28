import { describe, expect, it } from "vitest";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import {
  EMPTY_MEMBER_PROFILE_FORM_VALUES,
  buildCreateMemberPayload,
  buildLatestMemberSummary,
  buildUpdateMemberProfilePayload,
  memberProfileToFormValues,
  parseYearDigits,
  resolveMemberFieldError,
  type MemberProfileFormValues,
} from "./member-profile-form";

const KNOWN_FORM: MemberProfileFormValues = {
  nickname: "  สมปอง ใจดี ",
  alias: " พ่อปอง ",
  birthMode: "known",
  birthYear: "2505",
  birthMonth: "1",
  birthDay: "15",
  deathYear: "",
  lifeStatus: "living",
  lifeBookColor: "",
  occupation: " ทำสวน ",
  hobbies: "",
  catchphrase: "ค่อย ๆ ทำ",
  likes: "",
  dislikes: "เสียงดัง",
  bio: "  ",
};

describe("member profile form helpers", () => {
  it("parses digit-only B.E. years and rejects other text", () => {
    expect(parseYearDigits("2505")).toBe(2505);
    expect(parseYearDigits(" 2505 ")).toBe(2505);
    expect(parseYearDigits("")).toBeNull();
    expect(parseYearDigits("25.5")).toBeNull();
    expect(parseYearDigits("-1")).toBeNull();
    expect(parseYearDigits("ปี 2505")).toBeNull();
  });

  it("builds create payloads for known birth year, optional clearing, and duplicate confirm", () => {
    expect(buildCreateMemberPayload(KNOWN_FORM)).toEqual({
      nickname: "สมปอง ใจดี",
      alias: "พ่อปอง",
      birthYear: 2505,
      birthMonth: 1,
      birthDay: 15,
      deathYear: null,
      lifeStatus: "living",
      lifeBookColor: null,
      occupation: "ทำสวน",
      hobbies: null,
      catchphrase: "ค่อย ๆ ทำ",
      likes: null,
      dislikes: "เสียงดัง",
      bio: null,
    });
    expect(buildCreateMemberPayload(KNOWN_FORM, true)).toMatchObject({
      confirmDuplicateNickname: true,
    });
    expect(
      buildCreateMemberPayload({
        ...EMPTY_MEMBER_PROFILE_FORM_VALUES,
        nickname: "ไม่ทราบปี",
        birthMode: "unknown",
      }),
    ).toEqual({
      nickname: "ไม่ทราบปี",
      alias: null,
      birthYearUnknown: true,
      deathYear: null,
      lifeStatus: "unknown",
      lifeBookColor: null,
      occupation: null,
      hobbies: null,
      catchphrase: null,
      likes: null,
      dislikes: null,
      bio: null,
    });
    expect(
      buildCreateMemberPayload({ ...KNOWN_FORM, lifeBookColor: " A1B2C3 " }, false),
    ).toMatchObject({ lifeBookColor: "#a1b2c3" });
  });

  it("includes selected library media ids in create payloads", () => {
    expect(
      buildCreateMemberPayload(KNOWN_FORM, false, {
        portraitMediaId: "11111111-1111-4111-8111-111111111111",
        cardImageMediaId: null,
      }),
    ).toMatchObject({
      portraitMediaId: "11111111-1111-4111-8111-111111111111",
    });
    expect(
      buildCreateMemberPayload(KNOWN_FORM, true, {
        portraitMediaId: null,
        cardImageMediaId: "22222222-2222-4222-8222-222222222222",
      }),
    ).toMatchObject({
      cardImageMediaId: "22222222-2222-4222-8222-222222222222",
      confirmDuplicateNickname: true,
    });
    expect(
      buildCreateMemberPayload(KNOWN_FORM, false, {
        portraitMediaId: null,
        cardImageMediaId: null,
      }),
    ).not.toHaveProperty("portraitMediaId");
    expect(
      buildCreateMemberPayload(KNOWN_FORM, false, {
        portraitMediaId: null,
        cardImageMediaId: null,
      }),
    ).not.toHaveProperty("cardImageMediaId");
    expect(
      buildCreateMemberPayload(KNOWN_FORM, false, {
        portraitMediaId: "11111111-1111-4111-8111-111111111111",
        cardImageMediaId: "22222222-2222-4222-8222-222222222222",
      }),
    ).toMatchObject({
      portraitMediaId: "11111111-1111-4111-8111-111111111111",
      cardImageMediaId: "22222222-2222-4222-8222-222222222222",
    });
  });

  it("builds update payloads with expected revision and both birth modes", () => {
    expect(buildUpdateMemberProfilePayload(KNOWN_FORM, 7)).toEqual({
      nickname: "สมปอง ใจดี",
      alias: "พ่อปอง",
      birthYear: 2505,
      birthYearUnknown: false,
      birthMonth: 1,
      birthDay: 15,
      deathYear: null,
      lifeStatus: "living",
      lifeBookColor: null,
      occupation: "ทำสวน",
      hobbies: null,
      catchphrase: "ค่อย ๆ ทำ",
      likes: null,
      dislikes: "เสียงดัง",
      bio: null,
      expectedProfileRevision: 7,
    });
    expect(
      buildUpdateMemberProfilePayload(
        { ...EMPTY_MEMBER_PROFILE_FORM_VALUES, nickname: "เปลี่ยน", birthMode: "unknown" },
        3,
      ),
    ).toMatchObject({ birthYear: null, birthYearUnknown: true, expectedProfileRevision: 3 });
  });

  it("maps profile API data into form values and latest summaries", () => {
    const known = memberProfileToFormValues({
      nickname: "สมปอง",
      alias: null,
      birthYear: 2505,
      birthYearUnknown: false,
      birthMonth: 3,
      birthDay: 12,
      deathYear: 2550,
      lifeStatus: "deceased",
      lifeBookColor: "#c98d2e",
      occupation: null,
      hobbies: "ปลูกต้นไม้",
      catchphrase: null,
      likes: null,
      dislikes: null,
      bio: null,
    });
    expect(known).toMatchObject({
      nickname: "สมปอง",
      alias: "",
      birthMode: "known",
      birthYear: "2505",
      birthMonth: "3",
      birthDay: "12",
      deathYear: "2550",
      lifeStatus: "deceased",
      lifeBookColor: "#c98d2e",
      hobbies: "ปลูกต้นไม้",
    });
    const unknown = memberProfileToFormValues({
      nickname: "ไม่ทราบ",
      alias: "ป้า",
      birthYear: null,
      birthYearUnknown: true,
      birthMonth: null,
      birthDay: null,
      deathYear: null,
      lifeStatus: "unknown",
      lifeBookColor: null,
      occupation: null,
      hobbies: null,
      catchphrase: null,
      likes: null,
      dislikes: null,
      bio: null,
    });
    expect(unknown).toMatchObject({
      birthMode: "unknown",
      birthYear: "",
      birthMonth: "",
      birthDay: "",
      deathYear: "",
      lifeBookColor: "",
    });

    const summary = buildLatestMemberSummary({
      nickname: "สมปอง",
      alias: null,
      birthYear: null,
      birthYearUnknown: true,
      birthMonth: null,
      birthDay: null,
      deathYear: null,
      lifeStatus: "living",
      lifeBookColor: null,
      occupation: null,
      hobbies: null,
      catchphrase: null,
      likes: null,
      dislikes: null,
      bio: null,
    });
    expect(summary[0]).toEqual({
      label: MEMBER_MANAGEMENT_CONTENT.latestSummary.nickname,
      value: "สมปอง",
    });
    expect(summary[1]?.value).toBe(MEMBER_MANAGEMENT_CONTENT.emptyValue);
    expect(summary[2]?.value).toBe(MEMBER_MANAGEMENT_CONTENT.unknownBirthLabel);
    expect(summary[4]?.value).toBe("มีชีวิต");
    const knownSummary = buildLatestMemberSummary({
      nickname: "สมปอง",
      alias: null,
      birthYear: 2505,
      birthYearUnknown: false,
      birthMonth: 3,
      birthDay: 12,
      deathYear: null,
      lifeStatus: "living",
      lifeBookColor: null,
      occupation: null,
      hobbies: null,
      catchphrase: null,
      likes: null,
      dislikes: null,
      bio: null,
    });
    expect(knownSummary[2]?.value).toBe("12 มีนาคม พ.ศ. 2505");
    expect(knownSummary[11]).toEqual({
      label: MEMBER_MANAGEMENT_CONTENT.latestSummary.lifeBookColor,
      value: MEMBER_MANAGEMENT_CONTENT.emptyValue,
    });
  });

  it("maps server field error codes into Thai form messages", () => {
    expect(resolveMemberFieldError("deathYear", "BEFORE_BIRTH_YEAR")).toEqual({
      field: "deathYear",
      message: MEMBER_MANAGEMENT_CONTENT.validation.deathBeforeBirth,
    });
    expect(resolveMemberFieldError("birthYearUnknown", "CONFLICTS_WITH_BIRTH_YEAR")?.field).toBe(
      "birthYear",
    );
    expect(resolveMemberFieldError("nickname", "INVALID_LENGTH")?.message).toBe(
      MEMBER_MANAGEMENT_CONTENT.validation.nicknameTooLong,
    );
    expect(resolveMemberFieldError("birthMonth", "REQUIRED")?.message).toBe(
      MEMBER_MANAGEMENT_CONTENT.validation.birthMonthRequired,
    );
    expect(resolveMemberFieldError("birthDay", "INVALID")?.message).toBe(
      MEMBER_MANAGEMENT_CONTENT.validation.birthDayInvalid,
    );
    expect(resolveMemberFieldError("lifeBookColor", "INVALID_FORMAT")?.message).toBe(
      MEMBER_MANAGEMENT_CONTENT.validation.lifeBookColorInvalid,
    );
    expect(resolveMemberFieldError("unknownField", "INVALID_VALUE")).toBeNull();
  });
});
