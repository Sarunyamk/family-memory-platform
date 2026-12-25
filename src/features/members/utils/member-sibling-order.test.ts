import { describe, expect, it } from "vitest";
import type { MemberSiblingOrderMember } from "../types";
import {
  applySiblingOrderToChildren,
  formatSiblingOrderMemberLabel,
  formatSiblingOrderParentsLabel,
  isSameSiblingOrder,
  moveSiblingOrderItem,
} from "./member-sibling-order";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

describe("member sibling order helpers", () => {
  it("moves an item one slot and leaves boundary moves unchanged", () => {
    expect(moveSiblingOrderItem([A, B, C], 1, "up")).toEqual([B, A, C]);
    expect(moveSiblingOrderItem([A, B, C], 1, "down")).toEqual([A, C, B]);
    expect(moveSiblingOrderItem([A, B, C], 0, "up")).toEqual([A, B, C]);
    expect(moveSiblingOrderItem([A, B, C], 2, "down")).toEqual([A, B, C]);
    expect(moveSiblingOrderItem([A, B, C], 5, "up")).toEqual([A, B, C]);
  });

  it("compares sibling orders element by element", () => {
    expect(isSameSiblingOrder([A, B], [A, B])).toBe(true);
    expect(isSameSiblingOrder([A, B], [B, A])).toBe(false);
    expect(isSameSiblingOrder([A, B], [A])).toBe(false);
  });

  it("applies confirmed order while ignoring unknown/duplicate ids and appending missing", () => {
    const children = [
      { memberId: A, nickname: "ก" },
      { memberId: B, nickname: "ข" },
      { memberId: C, nickname: "ค" },
    ];
    expect(applySiblingOrderToChildren(children, [C, A, B]).map((c) => c.memberId)).toEqual([
      C,
      A,
      B,
    ]);
    expect(applySiblingOrderToChildren(children, [C, "unknown", C]).map((c) => c.memberId)).toEqual(
      [C, A, B],
    );
  });

  it("formats member and parent labels with aliases", () => {
    const first: MemberSiblingOrderMember = {
      memberId: A,
      nickname: "สมปอง",
      alias: "ปอง",
    };
    const second: MemberSiblingOrderMember = {
      memberId: B,
      nickname: "สมหมาย",
      alias: null,
    };
    expect(formatSiblingOrderMemberLabel(first)).toBe("สมปอง (ปอง)");
    expect(formatSiblingOrderMemberLabel(second)).toBe("สมหมาย");
    expect(formatSiblingOrderParentsLabel([first, second])).toBe("สมปอง (ปอง) และ สมหมาย");
  });
});
