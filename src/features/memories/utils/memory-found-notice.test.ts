import { describe, expect, it } from "vitest";
import { shouldShowMemoryFoundMascot } from "./memory-found-notice";

describe("memoryFound mascot notice gating", () => {
  it("shows only after a publish success notice", () => {
    expect(
      shouldShowMemoryFoundMascot({
        noticeMessage: "เผยแพร่ความทรงจำแล้ว",
        noticeAction: "publish",
      }),
    ).toBe(true);
  });

  it("does not show for other lifecycle notices, errors, or cleared state", () => {
    expect(
      shouldShowMemoryFoundMascot({
        noticeMessage: "เก็บความทรงจำเข้าคลังแล้ว",
        noticeAction: "archive",
      }),
    ).toBe(false);
    expect(shouldShowMemoryFoundMascot({ noticeMessage: null, noticeAction: "publish" })).toBe(
      false,
    );
    expect(
      shouldShowMemoryFoundMascot({ noticeMessage: "เผยแพร่ความทรงจำแล้ว", noticeAction: null }),
    ).toBe(false);
  });
});
