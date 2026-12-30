import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { BoardDetailView, BoardObjectView } from "../types";
import { applyBoardRoomEvent } from "./apply-board-room-event";

const boardId = randomUUID();
const familyId = randomUUID();

function textObject(overrides: Record<string, unknown> = {}): BoardObjectView {
  return {
    objectId: randomUUID(),
    boardId,
    creatorUserId: randomUUID(),
    creator: { userId: randomUUID(), displayName: "owner" },
    type: "text",
    transform: { x: 10, y: 20, width: 200, height: 80, rotation: 0 },
    layer: 1,
    locked: false,
    revision: 1,
    payload: { text: "hello", color: "#223a30", fontSize: 24 },
    reactions: {
      objectId: randomUUID(),
      viewerReaction: null,
      likeCount: 0,
      dislikeCount: 0,
      likedBy: [],
      dislikedBy: [],
    },
    createdAt: "2026-12-30T00:00:00.000Z",
    updatedAt: "2026-12-30T00:00:00.000Z",
    ...overrides,
  } as unknown as BoardObjectView;
}

function baseDetail(objects: BoardObjectView[]): BoardDetailView {
  return {
    boardId,
    familyId,
    name: "Board",
    description: null,
    theme: "memory",
    status: "active",
    archived: false,
    sheet: { x: 0, y: 0, width: 960, height: 640 },
    boardRevision: 1,
    spaceRevision: 1,
    creatorUserId: randomUUID(),
    creator: { userId: randomUUID(), displayName: "owner" },
    createdAt: "2026-12-30T00:00:00.000Z",
    updatedAt: "2026-12-30T00:00:00.000Z",
    archivedAt: null,
    counts: { objects: objects.length, images: 0 },
    objects,
  } as BoardDetailView;
}

function event(eventType: string, payload: Record<string, unknown>) {
  return {
    boardId,
    sequence: 1,
    boardRevision: 2,
    eventType,
    emittedAt: "2026-12-30T00:00:00.000Z",
    payload,
  } as never;
}

describe("applyBoardRoomEvent", () => {
  it("upserts and deletes committed objects", () => {
    const existing = textObject();
    const detail = baseDetail([existing]);
    const created = textObject({
      transform: { x: 50, y: 60, width: 100, height: 50, rotation: 0 },
    });
    const applied = applyBoardRoomEvent({
      detail,
      activeEdits: [],
      event: event("object_created", { object: created }),
    });
    expect(applied.kind).toBe("applied");
    if (applied.kind === "applied") {
      expect(applied.detail.objects).toHaveLength(2);
      expect(applied.detail.counts.objects).toBe(2);
    }
    const deleted = applyBoardRoomEvent({
      detail,
      activeEdits: [],
      event: event("object_deleted", { objectId: existing.objectId }),
    });
    expect(deleted.kind).toBe("applied");
    if (deleted.kind === "applied") {
      expect(deleted.detail.objects).toHaveLength(0);
    }
  });

  it("updates reactions and board fields without dropping objects", () => {
    const object = textObject();
    const detail = baseDetail([object]);
    const reactions = {
      objectId: object.objectId,
      viewerReaction: "like",
      likeCount: 1,
      dislikeCount: 0,
      likedBy: [{ userId: randomUUID(), displayName: "owner" }],
      dislikedBy: [],
    };
    const reacted = applyBoardRoomEvent({
      detail,
      activeEdits: [],
      event: event("reaction_changed", { objectId: object.objectId, reactions }),
    });
    expect(reacted.kind).toBe("applied");
    if (reacted.kind === "applied") {
      expect(reacted.detail.objects[0]?.reactions?.likeCount).toBe(1);
    }
    const renamed = applyBoardRoomEvent({
      detail,
      activeEdits: [],
      event: event("board_updated", {
        board: { ...detail, name: "Renamed", boardRevision: 2 },
      }),
    });
    expect(renamed.kind).toBe("applied");
    if (renamed.kind === "applied") {
      expect(renamed.detail.name).toBe("Renamed");
      expect(renamed.detail.objects).toHaveLength(1);
    }
  });

  it("tracks edit session summaries and requests delete/resync", () => {
    const objectId = randomUUID();
    const editSessionId = randomUUID();
    const active = applyBoardRoomEvent({
      detail: baseDetail([]),
      activeEdits: [],
      event: event("edit_session_changed", {
        objectId,
        editSessionId,
        state: "active",
        actorUserId: randomUUID(),
        actorDisplayName: "owner",
        expiresAt: "2026-12-30T00:00:30.000Z",
      }),
    });
    expect(active.kind).toBe("applied");
    if (active.kind === "applied") {
      expect(active.activeEdits).toHaveLength(1);
      const released = applyBoardRoomEvent({
        detail: active.detail,
        activeEdits: active.activeEdits,
        event: event("edit_session_changed", {
          objectId,
          editSessionId,
          state: "released",
          releaseReason: "saved",
        }),
      });
      expect(released.kind).toBe("applied");
      if (released.kind === "applied") expect(released.activeEdits).toHaveLength(0);
    }
    const deleted = applyBoardRoomEvent({
      detail: baseDetail([]),
      activeEdits: [],
      event: event("board_deleted", { boardId }),
    });
    expect(deleted).toEqual({ kind: "deleted", boardId });
    const resync = applyBoardRoomEvent({
      detail: baseDetail([]),
      activeEdits: [],
      event: event("access_changed", {}),
    });
    expect(resync).toEqual({ kind: "resync" });
  });
});
