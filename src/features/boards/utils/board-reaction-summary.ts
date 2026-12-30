import { BOARD_OBJECT_TYPE_LABELS, BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardObjectReactionStateView, BoardObjectView } from "../types";

export type BoardObjectReactionBadge = {
  text: string;
  ariaLabel: string;
};

function reactionCounts(reactions: BoardObjectReactionStateView): string[] {
  const parts: string[] = [];
  if (reactions.likeCount > 0) {
    parts.push(`${BOARDS_CONTENT.likeLabel} ${reactions.likeCount}`);
  }
  if (reactions.dislikeCount > 0) {
    parts.push(`${BOARDS_CONTENT.dislikeLabel} ${reactions.dislikeCount}`);
  }
  return parts;
}

function reactionNames(reactions: BoardObjectReactionStateView): string[] {
  const names: string[] = [];
  if (reactions.likedBy.length > 0) {
    names.push(
      `${BOARDS_CONTENT.likeLabel}: ${reactions.likedBy.map((person) => person.displayName).join(", ")}`,
    );
  }
  if (reactions.dislikedBy.length > 0) {
    names.push(
      `${BOARDS_CONTENT.dislikeLabel}: ${reactions.dislikedBy
        .map((person) => person.displayName)
        .join(", ")}`,
    );
  }
  return names;
}

export function buildBoardObjectReactionBadge(
  object: BoardObjectView,
): BoardObjectReactionBadge | null {
  if (object.type === "sticker") return null;
  const counts = reactionCounts(object.reactions);
  if (counts.length === 0) return null;
  const names = reactionNames(object.reactions);
  return {
    text: counts.join(" · "),
    ariaLabel: names.join(" · "),
  };
}

export function buildBoardReactionSummaryLines(objects: readonly BoardObjectView[]): string[] {
  const lines: string[] = [];
  for (const object of objects) {
    if (object.type === "sticker") continue;
    const counts = reactionCounts(object.reactions);
    if (counts.length === 0) continue;
    const names = reactionNames(object.reactions);
    lines.push(
      `${BOARD_OBJECT_TYPE_LABELS[object.type]}: ${counts.join(" · ")}${names.length > 0 ? ` (${names.join("; ")})` : ""}`,
    );
  }
  return lines;
}
