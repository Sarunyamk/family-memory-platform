import { describe, expect, it } from "vitest";
import type { BoardDetailView, BoardListView, BoardObjectView, BoardView } from "../types";
import {
  appendBoardObjectToDetail,
  mergeBoardDetailIntoListItem,
  mergeBoardViewIntoDetail,
  mergeBoardViewIntoListItem,
  toBoardListItem,
  upsertBoardListItem,
} from "./board-list-state";

function boardView(overrides: Partial<BoardView> = {}): BoardView {
  return {
    boardId: "board-1",
    familyId: "family-1",
    name: "บอร์ดแรก",
    description: null,
    theme: "memory",
    status: "active",
    archived: false,
    sheet: { x: 0, y: 0, width: 960, height: 640 },
    boardRevision: 1,
    spaceRevision: 1,
    creatorUserId: "user-1",
    creator: { userId: "user-1", displayName: "Owner" },
    createdAt: "2026-12-29T00:00:00.000Z",
    updatedAt: "2026-12-29T00:00:00.000Z",
    archivedAt: null,
    ...overrides,
  };
}

function listItem(overrides: Partial<BoardListView> = {}): BoardListView {
  return {
    ...boardView(),
    counts: { objects: 2, images: 1 },
    ...overrides,
  };
}

function detailView(overrides: Partial<BoardDetailView> = {}): BoardDetailView {
  return {
    ...boardView(),
    counts: { objects: 1, images: 1 },
    objects: [],
    ...overrides,
  };
}

function imageObject(objectId: string, layer: number): BoardObjectView {
  return {
    objectId,
    boardId: "board-1",
    creatorUserId: "user-1",
    creator: { userId: "user-1", displayName: "Owner" },
    type: "image",
    transform: { x: 10, y: 10, width: 100, height: 100, rotation: 0 },
    layer,
    locked: false,
    revision: 1,
    createdAt: "2026-12-29T00:00:00.000Z",
    updatedAt: "2026-12-29T00:00:00.000Z",
    payload: {
      media: {
        mediaId: "media-1",
        placeholder: false,
        reason: null,
        width: 400,
        height: 400,
      },
      crop: null,
    },
    reactions: {
      objectId,
      viewerReaction: null,
      likeCount: 0,
      dislikeCount: 0,
      likedBy: [],
      dislikedBy: [],
    },
  };
}

describe("board list state helpers", () => {
  it("creates zero-count list items for newly created boards", () => {
    const item = toBoardListItem(boardView({ boardId: "board-new" }));
    expect(item.counts).toEqual({ objects: 0, images: 0 });
  });

  it("upserts, replaces, and orders boards by createdAt then boardId", () => {
    const older = listItem({ boardId: "b-old", createdAt: "2026-12-29T00:00:01.000Z" });
    const newer = listItem({ boardId: "b-new", createdAt: "2026-12-29T00:00:02.000Z" });
    const items = upsertBoardListItem(upsertBoardListItem([newer], older), {
      ...older,
      name: "เปลี่ยนชื่อ",
    });
    expect(items.map((item) => item.boardId)).toEqual(["b-old", "b-new"]);
    expect(items[0]?.name).toBe("เปลี่ยนชื่อ");
    expect(items).toHaveLength(2);
  });

  it("preserves counts when merging BoardView updates", () => {
    const item = listItem({ counts: { objects: 3, images: 2 } });
    const updated = mergeBoardViewIntoListItem(
      item,
      boardView({ name: "ใหม่", theme: "travel", boardRevision: 2 }),
    );
    expect(updated.name).toBe("ใหม่");
    expect(updated.theme).toBe("travel");
    expect(updated.counts).toEqual({ objects: 3, images: 2 });

    const detail = detailView({ boardRevision: 4, objects: [imageObject("o1", 1)] });
    const mergedDetail = mergeBoardViewIntoDetail(
      detail,
      boardView({ status: "archived", archived: true, boardRevision: 5 }),
    );
    expect(mergedDetail.boardRevision).toBe(5);
    expect(mergedDetail.archived).toBe(true);
    expect(mergedDetail.counts).toEqual({ objects: 1, images: 1 });
    expect(mergedDetail.objects).toHaveLength(1);

    const syncedItem = mergeBoardDetailIntoListItem(item, {
      ...detail,
      counts: { objects: 7, images: 4 },
    });
    expect(syncedItem.counts).toEqual({ objects: 7, images: 4 });
  });

  it("appends a new object in layer order and refreshes counts", () => {
    const detail = detailView({ objects: [imageObject("o1", 5)] });
    const next = appendBoardObjectToDetail(detail, imageObject("o2", 1));
    expect(next.objects.map((object) => object.objectId)).toEqual(["o2", "o1"]);
    expect(next.counts).toEqual({ objects: 2, images: 2 });
  });
});
