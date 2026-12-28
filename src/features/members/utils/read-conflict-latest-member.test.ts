import { describe, expect, it } from "vitest";
import { readConflictLatestMember } from "./read-conflict-latest-member";

const latest = {
  memberId: "11111111-1111-4111-8111-111111111111",
  familyId: "22222222-2222-4222-8222-222222222222",
  nickname: "สมปอง ใจดี",
  profileRevision: 4,
  birthYear: 2505,
  birthYearUnknown: false,
  birthMonth: 1,
  birthDay: 12,
  deathYear: null,
  lifeStatus: "living",
  lifeBookColor: null,
};

describe("readConflictLatestMember", () => {
  it("returns the latest profile when the conflict details shape is valid", () => {
    expect(readConflictLatestMember({ latest })).toMatchObject({
      nickname: "สมปอง ใจดี",
      profileRevision: 4,
    });
  });

  it("rejects missing or malformed latest payloads", () => {
    expect(readConflictLatestMember(undefined)).toBeNull();
    expect(readConflictLatestMember({})).toBeNull();
    expect(readConflictLatestMember({ latest: { ...latest, profileRevision: "4" } })).toBeNull();
    expect(readConflictLatestMember({ latest: { ...latest, lifeStatus: "invalid" } })).toBeNull();
    expect(readConflictLatestMember({ latest: { ...latest, birthYear: "2505" } })).toBeNull();
    expect(readConflictLatestMember({ latest: { ...latest, birthMonth: "1" } })).toBeNull();
    expect(readConflictLatestMember({ latest: { ...latest, birthDay: "12" } })).toBeNull();
    expect(readConflictLatestMember({ latest: { ...latest, lifeBookColor: 12 } })).toBeNull();
    expect(
      readConflictLatestMember({ latest: { ...latest, lifeBookColor: "#c98d2e" } }),
    ).toMatchObject({ lifeBookColor: "#c98d2e" });
  });
});
