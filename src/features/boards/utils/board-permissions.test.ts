import { describe, expect, it } from "vitest";
import { canManageBoardForViewer } from "./board-permissions";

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
