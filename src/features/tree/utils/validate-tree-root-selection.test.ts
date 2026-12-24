import { describe, expect, it } from "vitest";
import { validateTreeRootSelection } from "./validate-tree-root-selection";

const CANDIDATES = ["member-a", "member-b", "member-c"];

describe("validateTreeRootSelection", () => {
  it("accepts one member or a distinct pair of candidates", () => {
    expect(
      validateTreeRootSelection({
        firstMemberId: "member-a",
        secondMemberId: "",
        candidateIds: CANDIDATES,
      }),
    ).toEqual({ ok: true, memberIds: ["member-a"] });
    expect(
      validateTreeRootSelection({
        firstMemberId: " member-a ",
        secondMemberId: " member-b ",
        candidateIds: CANDIDATES,
      }),
    ).toEqual({ ok: true, memberIds: ["member-a", "member-b"] });
  });

  it("rejects missing, duplicate, and unknown members with clear messages", () => {
    expect(
      validateTreeRootSelection({
        firstMemberId: "",
        secondMemberId: "member-b",
        candidateIds: CANDIDATES,
      }),
    ).toEqual({
      ok: false,
      message: "กรุณาเลือกสมาชิกอย่างน้อย 1 คนเป็นจุดเริ่มต้นผัง",
    });
    expect(
      validateTreeRootSelection({
        firstMemberId: "member-a",
        secondMemberId: "member-a",
        candidateIds: CANDIDATES,
      }),
    ).toEqual({
      ok: false,
      message: "กรุณาเลือกสมาชิก 2 คนที่ไม่ซ้ำกันสำหรับจุดเริ่มต้นผัง",
    });
    expect(
      validateTreeRootSelection({
        firstMemberId: "member-a",
        secondMemberId: "outsider",
        candidateIds: CANDIDATES,
      }),
    ).toEqual({
      ok: false,
      message: "ไม่พบสมาชิกที่เลือกในครอบครัวนี้ กรุณาเลือกใหม่",
    });
  });
});
