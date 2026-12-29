import type { Board } from "@/generated/prisma/client";
import { describe, expect, it } from "vitest";
import { projectBoard, type BoardCreatorRow } from "./board-projection";

const baseBoard: Board = {
  id: "11111111-1111-4111-8111-111111111111",
  familyId: "22222222-2222-4222-8222-222222222222",
  creatorUserId: "33333333-3333-4333-8333-333333333333",
  name: "ทริปครอบครัว",
  description: "ความทรงจำดีดี",
  theme: "travel",
  sheetX: -12,
  sheetY: 34,
  sheetWidth: 1024,
  sheetHeight: 768,
  boardRevision: 3,
  spaceRevision: 2,
  status: "active",
  archivedAt: null,
  createdAt: new Date("2026-12-29T03:04:05.678Z"),
  updatedAt: new Date("2026-12-29T04:05:06.789Z"),
};

const creator: BoardCreatorRow = {
  id: "33333333-3333-4333-8333-333333333333",
  username: "mink",
  displayUsername: "Mink",
};

describe("projectBoard", () => {
  it("projects metadata, sheet, revisions, creator and ISO timestamps", () => {
    expect(projectBoard(baseBoard, creator)).toEqual({
      boardId: baseBoard.id,
      familyId: baseBoard.familyId,
      name: "ทริปครอบครัว",
      description: "ความทรงจำดีดี",
      theme: "travel",
      status: "active",
      archived: false,
      sheet: { x: -12, y: 34, width: 1024, height: 768 },
      boardRevision: 3,
      spaceRevision: 2,
      creatorUserId: baseBoard.creatorUserId,
      creator: { userId: creator.id, displayName: "mink" },
      createdAt: "2026-12-29T03:04:05.678Z",
      updatedAt: "2026-12-29T04:05:06.789Z",
      archivedAt: null,
    });
  });

  it("projects archived boards with archivedAt and fallback creator names", () => {
    const archived = projectBoard(
      {
        ...baseBoard,
        status: "archived",
        archivedAt: new Date("2026-12-29T05:06:07.890Z"),
      },
      { id: creator.id, username: null, displayUsername: "Mink Display" },
    );
    expect(archived.status).toBe("archived");
    expect(archived.archived).toBe(true);
    expect(archived.archivedAt).toBe("2026-12-29T05:06:07.890Z");
    expect(archived.creator.displayName).toBe("Mink Display");

    const unnamed = projectBoard(baseBoard, {
      id: creator.id,
      username: null,
      displayUsername: null,
    });
    expect(unnamed.creator.displayName).toBe("ผู้ใช้");
  });
});
