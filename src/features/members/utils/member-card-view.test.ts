import { describe, expect, it } from "vitest";
import { PREVIEW_MEMBER_CARDS } from "@/features/ui-preview/constants/members-preview-content";
import { buildMemberCardView } from "./build-member-card-view";
import { buildMemberProfileDetailView } from "./build-member-profile-detail-view";
import { filterMemberCards } from "./filter-member-cards";
import type { MemberCardSource } from "../types";

const BASE_SOURCE: MemberCardSource = {
  memberId: "member-1",
  nickname: "สมชาย",
  alias: "ชายใหญ่",
  birthYear: 2480,
  birthYearUnknown: false,
  deathYear: null,
  lifeStatus: "living",
  occupation: "เกษตรกร",
  hobbies: null,
  catchphrase: null,
  bio: null,
  effectiveGeneration: 2,
  computedGeneration: 2,
  hasOverride: false,
  generationConflict: false,
  ownerLinked: true,
};

describe("member card presentation utils", () => {
  it("never fabricates a birth year when the member is explicitly unknown", () => {
    const view = buildMemberCardView({
      ...BASE_SOURCE,
      birthYear: null,
      birthYearUnknown: true,
      deathYear: null,
      lifeStatus: "unknown",
      occupation: null,
      ownerLinked: false,
    });
    expect(view.lifeStatusLabel).toBe("ไม่ทราบสถานะ");
    expect(view.ownerLabel).toBe("ยังไม่ผูกบัญชี");
    expect(view.details).toContainEqual({ label: "ปีเกิด", value: "ไม่ทราบปีเกิด" });
    expect(JSON.stringify(view.details)).not.toContain("พ.ศ.");
  });

  it("formats years, override/conflict notes, and detail rows", () => {
    const deceased = buildMemberCardView({
      ...BASE_SOURCE,
      deathYear: 2580,
      lifeStatus: "deceased",
      catchphrase: "กินข้าวหรือยัง",
    });
    expect(deceased.initial).toBe("ส");
    expect(deceased.lifeStatusLabel).toBe("เสียชีวิต");
    expect(deceased.details).toEqual(
      expect.arrayContaining([
        { label: "ปีเกิด", value: "พ.ศ. 2480" },
        { label: "ปีเสียชีวิต", value: "พ.ศ. 2580" },
        { label: "อาชีพ", value: "เกษตรกร" },
        { label: "คำพูดติดปาก", value: "“กินข้าวหรือยัง”" },
      ]),
    );

    const override = buildMemberCardView({ ...BASE_SOURCE, hasOverride: true });
    expect(override.generationTone).toBe("accent");
    expect(override.details).toContainEqual({ label: "รุ่น", value: "กำหนดรุ่นเอง" });

    const conflict = buildMemberCardView({
      ...BASE_SOURCE,
      effectiveGeneration: 3,
      computedGeneration: 2,
      hasOverride: true,
      generationConflict: true,
    });
    expect(conflict.generationLabel).toBe("รุ่นที่ 3");
    expect(conflict.generationTone).toBe("warning");
    expect(conflict.details).toContainEqual({
      label: "รุ่น",
      value: "ขัดกับค่าที่คำนวณจากกราฟ (รุ่นที่ 2)",
    });
  });

  it("builds profile detail facts with likes/dislikes and without inventing unknown values", () => {
    const profile = buildMemberProfileDetailView({
      ...BASE_SOURCE,
      birthYear: null,
      birthYearUnknown: true,
      likes: "ต้นมะม่วงหลังบ้าน",
      dislikes: "เสียงดังตอนเช้า",
    });
    expect(profile.nickname).toBe("สมชาย");
    expect(profile.facts).toContainEqual({ label: "ปีเกิด", value: "ไม่ทราบปีเกิด" });
    expect(profile.facts).toContainEqual({ label: "ความชอบ", value: "ต้นมะม่วงหลังบ้าน" });
    expect(profile.facts).toContainEqual({ label: "ไม่ชอบ", value: "เสียงดังตอนเช้า" });
    expect(profile.facts).not.toContainEqual({ label: "คำพูดติดปาก", value: "null" });

    const withoutOptional = buildMemberProfileDetailView({
      ...BASE_SOURCE,
      likes: null,
      dislikes: null,
      occupation: null,
      hobbies: null,
      alias: null,
      bio: null,
    });
    expect(withoutOptional.alias).toBeNull();
    expect(withoutOptional.bio).toBeNull();
    expect(withoutOptional.facts.map((fact) => fact.label)).toEqual(["ปีเกิด"]);
  });

  it("filters by nickname/alias, generation, and life status", () => {
    expect(
      filterMemberCards(PREVIEW_MEMBER_CARDS, { query: "", generation: "all", lifeStatus: "all" }),
    ).toHaveLength(5);
    expect(
      filterMemberCards(PREVIEW_MEMBER_CARDS, {
        query: "สมชาย",
        generation: "all",
        lifeStatus: "all",
      }).map((card) => card.nickname),
    ).toEqual(["ปู่สมชาย"]);
    expect(
      filterMemberCards(PREVIEW_MEMBER_CARDS, {
        query: "หญิง",
        generation: "all",
        lifeStatus: "all",
      }).map((card) => card.nickname),
    ).toEqual(["น้าสมหญิง"]);
    expect(
      filterMemberCards(PREVIEW_MEMBER_CARDS, {
        query: "",
        generation: "2",
        lifeStatus: "all",
      }).map((card) => card.nickname),
    ).toEqual(["พ่อสมปอง", "น้าสมหญิง"]);
    expect(
      filterMemberCards(PREVIEW_MEMBER_CARDS, {
        query: "",
        generation: "all",
        lifeStatus: "living",
      }),
    ).toHaveLength(3);
    expect(
      filterMemberCards(PREVIEW_MEMBER_CARDS, {
        query: "ไม่มีชื่อนี้",
        generation: "all",
        lifeStatus: "all",
      }),
    ).toEqual([]);
  });
});
