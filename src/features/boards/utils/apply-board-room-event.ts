import type { BoardObjectReactionStateView, BoardObjectView } from "@/domain/schemas/board-object";
import type {
  BoardActiveEditSummaryView,
  BoardRoomEventEnvelope,
} from "@/domain/schemas/board-realtime";
import type { BoardView } from "@/domain/schemas/board";
import type { BoardDetailView } from "../types";
import { sortBoardObjectsByLayer } from "./board-object-order";

export type BoardRealtimeApplyResult =
  | {
      kind: "applied";
      detail: BoardDetailView;
      activeEdits: BoardActiveEditSummaryView[];
    }
  | { kind: "deleted"; boardId: string }
  | { kind: "resync" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBoardObjectLike(value: unknown): value is BoardObjectView {
  if (!isRecord(value)) return false;
  return (
    typeof value.objectId === "string" &&
    typeof value.boardId === "string" &&
    typeof value.type === "string" &&
    typeof value.revision === "number" &&
    isRecord(value.transform) &&
    isRecord(value.payload) &&
    isRecord(value.creator)
  );
}

function isReactionStateLike(value: unknown): value is BoardObjectReactionStateView {
  if (!isRecord(value)) return false;
  return (
    typeof value.objectId === "string" &&
    typeof value.likeCount === "number" &&
    typeof value.dislikeCount === "number" &&
    Array.isArray(value.likedBy) &&
    Array.isArray(value.dislikedBy)
  );
}

function withObjects(detail: BoardDetailView, objects: BoardObjectView[]): BoardDetailView {
  const sorted = sortBoardObjectsByLayer(objects);
  return {
    ...detail,
    objects: sorted,
    counts: {
      objects: sorted.length,
      images: sorted.filter((object) => object.type === "image").length,
    },
  };
}

function asBoardView(value: unknown): BoardView | null {
  if (!isRecord(value)) return null;
  if (typeof value.boardId !== "string" || typeof value.name !== "string") return null;
  if (typeof value.boardRevision !== "number" || typeof value.spaceRevision !== "number") {
    return null;
  }
  return value as unknown as BoardView;
}

function applyEditSessionEvent(
  activeEdits: readonly BoardActiveEditSummaryView[],
  payload: Record<string, unknown>,
): BoardActiveEditSummaryView[] | null {
  const { objectId, editSessionId, state, actorUserId, actorDisplayName, expiresAt } = payload;
  if (
    typeof objectId !== "string" ||
    typeof editSessionId !== "string" ||
    (state !== "active" && state !== "released")
  ) {
    return null;
  }
  if (state === "released") {
    return activeEdits.filter((item) => item.editSessionId !== editSessionId);
  }
  if (
    typeof actorUserId !== "string" ||
    typeof actorDisplayName !== "string" ||
    typeof expiresAt !== "string"
  ) {
    return null;
  }
  const next: BoardActiveEditSummaryView = {
    objectId,
    editSessionId,
    actorUserId,
    actorDisplayName,
    expiresAt,
  };
  const withoutExisting = activeEdits.filter(
    (item) => item.editSessionId !== editSessionId && item.objectId !== objectId,
  );
  return [...withoutExisting, next].sort((a, b) => a.objectId.localeCompare(b.objectId));
}

/**
 * Applies one committed room event to the page's board snapshot. Events never
 * contain draft/unsaved state; a refresh is requested when the event shape is
 * unknown so clients never guess or overwrite newer committed state.
 */
export function applyBoardRoomEvent(params: {
  detail: BoardDetailView;
  activeEdits: readonly BoardActiveEditSummaryView[];
  event: BoardRoomEventEnvelope;
}): BoardRealtimeApplyResult {
  const { detail, activeEdits, event } = params;
  const payload = event.payload;
  if (event.eventType === "object_created" || event.eventType === "object_updated") {
    if (!isBoardObjectLike(payload.object)) return { kind: "resync" };
    const object = payload.object;
    if (object.boardId !== detail.boardId) return { kind: "resync" };
    const withoutExisting = detail.objects.filter((item) => item.objectId !== object.objectId);
    return {
      kind: "applied",
      detail: withObjects(detail, [...withoutExisting, object]),
      activeEdits: [...activeEdits],
    };
  }
  if (event.eventType === "object_deleted") {
    const { objectId } = payload;
    if (typeof objectId !== "string") return { kind: "resync" };
    return {
      kind: "applied",
      detail: withObjects(
        detail,
        detail.objects.filter((item) => item.objectId !== objectId),
      ),
      activeEdits: activeEdits.filter((item) => item.objectId !== objectId),
    };
  }
  if (event.eventType === "reaction_changed") {
    const { objectId, reactions } = payload;
    if (typeof objectId !== "string" || !isReactionStateLike(reactions)) {
      return { kind: "resync" };
    }
    return {
      kind: "applied",
      detail: {
        ...detail,
        objects: detail.objects.map((object) =>
          object.objectId === objectId && object.type !== "sticker"
            ? { ...object, reactions }
            : object,
        ),
      },
      activeEdits: [...activeEdits],
    };
  }
  if (event.eventType === "edit_session_changed") {
    const nextEdits = applyEditSessionEvent(activeEdits, payload);
    if (!nextEdits) return { kind: "resync" };
    return { kind: "applied", detail, activeEdits: nextEdits };
  }
  if (
    event.eventType === "board_updated" ||
    event.eventType === "sheet_layout_updated" ||
    event.eventType === "board_archived" ||
    event.eventType === "board_unarchived"
  ) {
    const board = asBoardView(payload.board);
    if (!board || board.boardId !== detail.boardId) return { kind: "resync" };
    return {
      kind: "applied",
      detail: {
        ...detail,
        ...board,
        counts: detail.counts,
        objects: detail.objects,
      },
      activeEdits: [...activeEdits],
    };
  }
  if (event.eventType === "board_deleted") {
    const { boardId } = payload;
    if (typeof boardId === "string" && boardId === detail.boardId) {
      return { kind: "deleted", boardId };
    }
    return { kind: "resync" };
  }
  if (event.eventType === "access_changed") {
    return { kind: "resync" };
  }
  return { kind: "resync" };
}
