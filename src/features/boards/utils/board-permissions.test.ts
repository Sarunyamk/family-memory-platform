import { describe, expect, it } from "vitest";
import { canManageBoardForViewer, canManageBoardObjectForViewer } from "./board-permissions";

describe("canManageBoardForViewer", () => {
  it("allows the creator or a board.manage_all holder", () => {
    expect(
      canManageBoardForViewer({
        creatorUserId: "user-1",
        currentUserId: "user-1",
        canManageAllBoards: false,
      }),
    ).toBe(true);
    expect(
      canManageBoardForViewer({
        creatorUserId: "user-1",
        currentUserId: "user-2",
        canManageAllBoards: true,
      }),
    ).toBe(true);
  });

  it("does not grant management to other members without the capability", () => {
    expect(
      canManageBoardForViewer({
        creatorUserId: "user-1",
        currentUserId: "user-2",
        canManageAllBoards: false,
      }),
    ).toBe(false);
  });
});

describe("canManageBoardObjectForViewer", () => {
  it("allows object creator, board creator, or board.manage_all holder", () => {
    const base = {
      objectCreatorUserId: "user-1",
      boardCreatorUserId: "user-2",
      currentUserId: "user-3",
      canManageAllBoards: false,
    };
    expect(canManageBoardObjectForViewer({ ...base, currentUserId: "user-1" })).toBe(true);
    expect(canManageBoardObjectForViewer({ ...base, currentUserId: "user-2" })).toBe(true);
    expect(canManageBoardObjectForViewer({ ...base, canManageAllBoards: true })).toBe(true);
    expect(canManageBoardObjectForViewer(base)).toBe(false);
  });
});
