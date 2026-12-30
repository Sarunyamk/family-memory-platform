"use client";

import { Button } from "@/components/ui/button";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardObjectEditor } from "../hooks/use-board-object-editor";

export type BoardHistoryControlsProps = {
  editor: BoardObjectEditor;
};

/** Per-page undo/redo controls for the board editor (Ctrl/Cmd+Z also works). */
export function BoardHistoryControls({ editor }: BoardHistoryControlsProps) {
  return (
    <div
      role="group"
      aria-label={BOARDS_CONTENT.historyControlsLabel}
      className="our-board-history-controls"
    >
      <Button
        type="button"
        variant="secondary"
        disabled={!editor.canUndo || editor.pending}
        onClick={editor.undo}
      >
        {BOARDS_CONTENT.undoAction}
      </Button>
      <Button
        type="button"
        variant="secondary"
        disabled={!editor.canRedo || editor.pending}
        onClick={editor.redo}
      >
        {BOARDS_CONTENT.redoAction}
      </Button>
    </div>
  );
}
