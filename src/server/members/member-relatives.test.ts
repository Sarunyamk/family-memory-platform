import { describe, expect, it } from "vitest";
import { groupMemberRelatives } from "./member-relatives";

const MEMBER_ID = "member-self";

function row(params: {
  kind: "parent_child" | "partner";
  from: { id: string; nickname: string; deletedAt?: Date | null };
  to: { id: string; nickname: string; deletedAt?: Date | null };
}) {
  return {
    kind: params.kind,
    fromMemberId: params.from.id,
    toMemberId: params.to.id,
    fromMember: {
      id: params.from.id,
      nickname: params.from.nickname,
      deletedAt: params.from.deletedAt ?? null,
    },
    toMember: {
      id: params.to.id,
      nickname: params.to.nickname,
      deletedAt: params.to.deletedAt ?? null,
    },
  };
}

describe("groupMemberRelatives", () => {
  it("groups parents, partners, children, and siblings from active relationships", () => {
    const rows = [
      row({
        kind: "parent_child",
        from: { id: "p1", nickname: "พ่อสมชาย" },
        to: { id: MEMBER_ID, nickname: "เรา" },
      }),
      row({
        kind: "parent_child",
        from: { id: "p2", nickname: "แม่สมศรี" },
        to: { id: MEMBER_ID, nickname: "เรา" },
      }),
      row({
        kind: "partner",
        from: { id: MEMBER_ID, nickname: "เรา" },
        to: { id: "sp1", nickname: "คู่สมรส" },
      }),
      row({
        kind: "parent_child",
        from: { id: MEMBER_ID, nickname: "เรา" },
        to: { id: "c1", nickname: "ลูกหนึ่ง" },
      }),
      row({
        kind: "parent_child",
        from: { id: "deleted", nickname: "ถูกลบ", deletedAt: new Date() },
        to: { id: MEMBER_ID, nickname: "เรา" },
      }),
    ];
    const siblings = [
      row({
        kind: "parent_child",
        from: { id: "p1", nickname: "พ่อสมชาย" },
        to: { id: "sib1", nickname: "น้องสาว" },
      }),
      row({
        kind: "parent_child",
        from: { id: "p2", nickname: "แม่สมศรี" },
        to: { id: "sib1", nickname: "น้องสาว" },
      }),
      row({
        kind: "parent_child",
        from: { id: "p1", nickname: "พ่อสมชาย" },
        to: { id: MEMBER_ID, nickname: "เรา" },
      }),
    ];

    expect(groupMemberRelatives(MEMBER_ID, rows, siblings)).toEqual([
      {
        kind: "parents",
        members: [
          { memberId: "p1", nickname: "พ่อสมชาย" },
          { memberId: "p2", nickname: "แม่สมศรี" },
        ],
      },
      { kind: "partners", members: [{ memberId: "sp1", nickname: "คู่สมรส" }] },
      { kind: "children", members: [{ memberId: "c1", nickname: "ลูกหนึ่ง" }] },
      { kind: "siblings", members: [{ memberId: "sib1", nickname: "น้องสาว" }] },
    ]);
  });

  it("returns no empty groups", () => {
    expect(groupMemberRelatives(MEMBER_ID, [])).toEqual([]);
  });
});
