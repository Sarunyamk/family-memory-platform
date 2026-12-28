import { describe, expect, it } from "vitest";
import { buildGenerationFilterOptions } from "./build-generation-filter-options";
import { buildLifeBookMemoryView } from "./build-life-book-memory-view";
import { buildMemberRelativeGroupViews } from "./build-member-relative-group-views";
import { buildMembersQueryString } from "./build-members-query-string";
import { formatLifeBookEventDate } from "./format-life-book-event-date";

describe("member view builders", () => {
  it("builds sorted generation filter options with a real all option", () => {
    expect(buildGenerationFilterOptions([3, 1, 3, 2])).toEqual([
      { value: "all", label: "ทุกรุ่น" },
      { value: "1", label: "รุ่น 1" },
      { value: "2", label: "รุ่น 2" },
      { value: "3", label: "รุ่น 3" },
    ]);
  });

  it("formats Life Book event dates according to precision", () => {
    expect(
      formatLifeBookEventDate({
        precision: "unknown",
        eventYear: null,
        eventMonth: null,
        eventDay: null,
      }),
    ).toBe("ไม่ทราบวันที่");
    expect(
      formatLifeBookEventDate({
        precision: "year",
        eventYear: 2510,
        eventMonth: null,
        eventDay: null,
      }),
    ).toBe("พ.ศ. 2510");
    expect(
      formatLifeBookEventDate({
        precision: "month",
        eventYear: 2508,
        eventMonth: 4,
        eventDay: null,
      }),
    ).toBe("เม.ย. 2508");
    expect(
      formatLifeBookEventDate({
        precision: "day",
        eventYear: 2508,
        eventMonth: 4,
        eventDay: 12,
      }),
    ).toBe("12 เม.ย. 2508");
  });

  it("builds Life Book memory cards and relative group labels", () => {
    expect(
      buildLifeBookMemoryView({
        memoryId: "m1",
        title: "เช้าที่สวนหลังบ้าน",
        eventDate: {
          precision: "year",
          eventYear: 2510,
          eventMonth: null,
          eventDay: null,
        },
        coverMedia: {
          mediaId: "media-1",
          placeholder: false,
          reason: null,
        },
        archived: false,
        likeInfo: { count: 3, likedByViewer: false },
      }),
    ).toEqual({
      memoryId: "m1",
      title: "เช้าที่สวนหลังบ้าน",
      eventDateLabel: "พ.ศ. 2510",
      archived: false,
      likeSummary: "ถูกใจ 3 ครั้ง",
      coverMediaId: "media-1",
    });

    expect(
      buildMemberRelativeGroupViews([
        {
          kind: "parents",
          members: [
            { memberId: "p1", nickname: "พ่อสมชาย" },
            { memberId: "p2", nickname: "แม่สมศรี" },
          ],
        },
        { kind: "siblings", members: [{ memberId: "s1", nickname: "น้องสาว" }] },
      ]),
    ).toEqual([
      {
        label: "พ่อแม่",
        members: [
          { memberId: "p1", nickname: "พ่อสมชาย" },
          { memberId: "p2", nickname: "แม่สมศรี" },
        ],
      },
      { label: "พี่น้อง", members: [{ memberId: "s1", nickname: "น้องสาว" }] },
    ]);
  });

  it("serializes only present member list query parameters", () => {
    expect(buildMembersQueryString({})).toBe("");
    expect(
      buildMembersQueryString({
        query: "  สมชาย ",
        generation: 2,
        lifeStatus: "living",
        cursor: "cursor-1",
        limit: 20,
      }),
    ).toBe(
      "?query=%E0%B8%AA%E0%B8%A1%E0%B8%8A%E0%B8%B2%E0%B8%A2&generation=2&lifeStatus=living&cursor=cursor-1&limit=20",
    );
    expect(buildMembersQueryString({ generation: 0, query: "   " })).toBe("");
  });
});
