import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardListView } from "../types";
import { resolveBoardThemeOption } from "../utils/board-theme";
import { BoardThemeArt } from "./board-theme-art";

export type BoardCanvasSheetProps = {
  board: BoardListView;
  onOpen: (boardId: string) => void;
};

/** One board sheet placed freely in the Family board canvas world. */
export function BoardCanvasSheet({ board, onOpen }: BoardCanvasSheetProps) {
  const theme = resolveBoardThemeOption(board.theme);
  return (
    <button
      type="button"
      className="our-board-canvas-sheet"
      data-board-theme={board.theme}
      data-archived={board.archived ? "true" : "false"}
      onClick={() => onOpen(board.boardId)}
    >
      <span className="sr-only">{`${BOARDS_CONTENT.openSheetAction}: `}</span>
      <span className="our-board-canvas-sheet-art" aria-hidden="true">
        <BoardThemeArt theme={board.theme} />
      </span>
      <span className="our-board-canvas-sheet-title">{board.name}</span>
      <span className="our-board-canvas-sheet-meta">
        <span className="our-board-chip">{theme.label}</span>
        <span className="our-board-chip our-board-chip--stat">
          {`${board.counts.objects} ${BOARDS_CONTENT.objectCountSuffix} · ${board.counts.images} ${BOARDS_CONTENT.imageCountSuffix}`}
        </span>
        {board.archived ? (
          <span className="our-board-chip our-board-chip--archived">
            {BOARDS_CONTENT.archivedBadge}
          </span>
        ) : null}
      </span>
    </button>
  );
}
