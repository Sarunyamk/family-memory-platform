import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView } from "../types";
import { buildBoardStageStyle } from "../utils/board-object-preview-style";
import { buildBoardObjectLayerIndices } from "../utils/board-object-order";
import { BoardObjectPreview } from "./board-object-preview";
import { BoardThemeArt } from "./board-theme-art";

export type BoardDetailStageProps = {
  familyId: string;
  board: BoardDetailView;
};

/** Read-only board sheet preview with real object placement, crop, and themes. */
export function BoardDetailStage({ familyId, board }: BoardDetailStageProps) {
  const layerIndices = buildBoardObjectLayerIndices(board.objects);
  const orderedObjects = [...board.objects].sort((a, b) => {
    const layerIndexA = layerIndices.get(a.objectId) ?? 0;
    const layerIndexB = layerIndices.get(b.objectId) ?? 0;
    return layerIndexA - layerIndexB;
  });
  return (
    <div className="our-board-stage-frame">
      <div
        className="our-board-stage"
        style={buildBoardStageStyle(board.sheet)}
        data-board-theme={board.theme}
        role="group"
        aria-label={`${BOARDS_CONTENT.sheetAriaPrefix}: ${board.name}`}
      >
        <BoardThemeArt theme={board.theme} className="our-board-stage-art" />
        <div className="our-board-objects">
          {orderedObjects.map((object) => (
            <BoardObjectPreview
              key={object.objectId}
              familyId={familyId}
              boardName={board.name}
              object={object}
              sheetWidth={board.sheet.width}
              sheetHeight={board.sheet.height}
              layerIndex={layerIndices.get(object.objectId) ?? 1}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
