import { describe, expect, it } from "vitest";
import { resolveBoardObjectCanManage } from "./board-object-access";

describe("board object management decisions", () => {
  it("allows object creator, board creator, or board.manage_all holder", () => {
    const cases: Array<{
      isObjectCreator: boolean;
      isBoardCreator: boolean;
      hasBoardManageAll: boolean;
      expected: boolean;
    }> = [
      {
        isObjectCreator: true,
        isBoardCreator: false,
        hasBoardManageAll: false,
        expected: true,
      },
      {
        isObjectCreator: false,
        isBoardCreator: true,
        hasBoardManageAll: false,
        expected: true,
      },
      {
        isObjectCreator: false,
        isBoardCreator: false,
        hasBoardManageAll: true,
        expected: true,
      },
      {
        isObjectCreator: false,
        isBoardCreator: false,
        hasBoardManageAll: false,
        expected: false,
      },
      {
        isObjectCreator: true,
        isBoardCreator: true,
        hasBoardManageAll: true,
        expected: true,
      },
    ];
    for (const entry of cases) {
      expect(
        resolveBoardObjectCanManage({
          isObjectCreator: entry.isObjectCreator,
          isBoardCreator: entry.isBoardCreator,
          hasBoardManageAll: entry.hasBoardManageAll,
        }),
      ).toBe(entry.expected);
    }
  });
});
