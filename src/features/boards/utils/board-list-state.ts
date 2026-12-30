import type { BoardDetailView, BoardListView, BoardObjectView, BoardView } from "../types";
import { sortBoardObjectsByLayer } from "./board-object-order";

function compareBoardListItems(a: BoardListView, b: BoardListView): number {
  const createdAt = a.createdAt.localeCompare(b.createdAt);
  if (createdAt !== 0) return createdAt;
  return a.boardId.localeCompare(b.boardId);
}

export function toBoardListItem(board: BoardView): BoardListView {
  return { ...board, counts: { objects: 0, images: 0 } };
}

export function upsertBoardListItem(
  items: readonly BoardListView[],
  incoming: BoardListView,
): BoardListView[] {
  const withoutExisting = items.filter((item) => item.boardId !== incoming.boardId);
  return [...withoutExisting, incoming].sort(compareBoardListItems);
}

export function mergeBoardViewIntoListItem(item: BoardListView, view: BoardView): BoardListView {
  return { ...view, counts: item.counts };
}

export function mergeBoardDetailIntoListItem(
  item: BoardListView,
  detail: BoardDetailView,
): BoardListView {
  return { ...mergeBoardViewIntoListItem(item, detail), counts: detail.counts };
}

export function mergeBoardViewIntoDetail(
  detail: BoardDetailView,
  view: BoardView,
): BoardDetailView {
  return { ...view, counts: detail.counts, objects: detail.objects };
}

export function appendBoardObjectToDetail(
  detail: BoardDetailView,
  object: BoardObjectView,
): BoardDetailView {
  const withoutExisting = detail.objects.filter((item) => item.objectId !== object.objectId);
  const objects = sortBoardObjectsByLayer([...withoutExisting, object]);
  return {
    ...detail,
    objects,
    counts: {
      objects: objects.length,
      images: objects.filter((item) => item.type === "image").length,
    },
  };
}
