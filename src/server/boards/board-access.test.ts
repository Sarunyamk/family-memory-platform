import { describe, expect, it } from "vitest";
import { ApiError } from "@/server/http/api-error";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import {
  assertBoardActive,
  assertBoardManageReplayAccess,
  boardActorRoleSummary,
  requireManagedBoard,
  resolveBoardCanManage,
} from "./board-access";

describe("board access decisions", () => {
  it("keeps creator management rights even when board.manage_all is denied", () => {
    expect(resolveBoardCanManage({ isCreator: true, hasBoardManageAll: false })).toBe(true);
    expect(resolveBoardCanManage({ isCreator: true, hasBoardManageAll: true })).toBe(true);
    expect(resolveBoardCanManage({ isCreator: false, hasBoardManageAll: true })).toBe(true);
    expect(resolveBoardCanManage({ isCreator: false, hasBoardManageAll: false })).toBe(false);
  });

  it("rejects mutations on archived boards with BOARD_ARCHIVED", () => {
    expect(() => assertBoardActive({ status: "active" })).not.toThrow();
    try {
      assertBoardActive({ status: "archived" });
      throw new Error("expected assertBoardActive to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      const apiError = error as ApiError;
      expect(apiError.status).toBe(409);
      expect(apiError.code).toBe(API_ERROR_CODES.boardArchived);
    }
  });

  it("summarizes the first role or family_member fallback", () => {
    expect(
      boardActorRoleSummary({
        id: "00000000-0000-0000-0000-000000000001",
        familyId: "00000000-0000-0000-0000-000000000002",
        userId: "00000000-0000-0000-0000-000000000003",
        roles: ["family_owner"],
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    ).toBe("family_owner");
    expect(
      boardActorRoleSummary({
        id: "00000000-0000-0000-0000-000000000001",
        familyId: "00000000-0000-0000-0000-000000000002",
        userId: "00000000-0000-0000-0000-000000000003",
        roles: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    ).toBe("family_member");
  });

  it("exports service guards as functions", () => {
    expect(typeof requireManagedBoard).toBe("function");
    expect(typeof assertBoardManageReplayAccess).toBe("function");
  });
});
