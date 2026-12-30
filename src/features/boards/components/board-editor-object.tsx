"use client";

import type { KeyboardEvent, PointerEvent } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { BOARD_OBJECT_TYPE_LABELS, BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardObjectTransform, BoardObjectView } from "../types";
import type { BoardEditorGestureMode } from "../hooks/use-board-object-editor";
import { buildBoardObjectPlacementStyle } from "../utils/board-object-preview-style";
import { BoardObjectContentView } from "./board-object-content";

export type BoardEditorObjectProps = {
  familyId: string;
  boardName: string;
  object: BoardObjectView;
  sheetWidth: number;
  sheetHeight: number;
  layerIndex: number;
  transform: BoardObjectTransform;
  interactive: boolean;
  entering?: boolean;
  selected: boolean;
  canEdit: boolean;
  draggingMode: BoardEditorGestureMode | null;
  releasingMode: BoardEditorGestureMode | null;
  onBodyPointerDown: (event: PointerEvent<HTMLElement>, object: BoardObjectView) => void;
  onResizePointerDown: (event: PointerEvent<HTMLElement>, object: BoardObjectView) => void;
  onRotatePointerDown: (event: PointerEvent<HTMLElement>, object: BoardObjectView) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onActivate: (object: BoardObjectView) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>, object: BoardObjectView) => void;
};

/** Positioned board object wrapper with optional selection frame and handles. */
export function BoardEditorObject({
  familyId,
  boardName,
  object,
  sheetWidth,
  sheetHeight,
  layerIndex,
  transform,
  interactive,
  entering = false,
  selected,
  canEdit,
  draggingMode,
  releasingMode,
  onBodyPointerDown,
  onResizePointerDown,
  onRotatePointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onActivate,
  onKeyDown,
}: BoardEditorObjectProps) {
  const placement = buildBoardObjectPlacementStyle({
    transform,
    sheetWidth,
    sheetHeight,
    zIndex: layerIndex,
  });
  const showHandles = interactive && selected && canEdit;
  return (
    <div
      className={joinClassNames("our-board-object", "our-board-editor-object")}
      data-object-type={object.type}
      data-object-id={object.objectId}
      data-interactive={interactive ? "true" : "false"}
      data-selected={selected ? "true" : "false"}
      data-locked={object.locked ? "true" : "false"}
      data-dragging={draggingMode ?? undefined}
      data-release-kind={releasingMode ?? undefined}
      data-entering={entering ? "true" : undefined}
      style={placement}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-pressed={interactive ? selected : undefined}
      onPointerDown={
        interactive
          ? (event) => {
              event.stopPropagation();
              onBodyPointerDown(event, object);
            }
          : undefined
      }
      onPointerMove={interactive ? onPointerMove : undefined}
      onPointerUp={interactive ? onPointerUp : undefined}
      onPointerCancel={interactive ? onPointerCancel : undefined}
      onFocus={
        interactive
          ? () => {
              onActivate(object);
            }
          : undefined
      }
      onKeyDown={
        interactive
          ? (event) => {
              onKeyDown(event, object);
            }
          : undefined
      }
    >
      {interactive ? (
        <span className="sr-only">{`${BOARDS_CONTENT.objectSrPrefix} ${BOARD_OBJECT_TYPE_LABELS[object.type]} `}</span>
      ) : null}
      <BoardObjectContentView
        familyId={familyId}
        boardName={boardName}
        object={object}
        sheetWidth={sheetWidth}
        interactive={interactive}
      />
      {showHandles ? (
        <>
          <span className="our-board-selection-frame" aria-hidden="true" />
          <span
            className="our-board-object-handle our-board-object-handle--rotate"
            aria-hidden="true"
            onPointerDown={(event) => {
              event.stopPropagation();
              onRotatePointerDown(event, object);
            }}
          >
            <svg viewBox="0 0 24 24" className="our-board-object-handle-icon">
              <path
                d="M19 12a7 7 0 1 1-2.05-4.95M19 4v4h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span
            className="our-board-object-handle our-board-object-handle--resize"
            aria-hidden="true"
            onPointerDown={(event) => {
              event.stopPropagation();
              onResizePointerDown(event, object);
            }}
          >
            <svg viewBox="0 0 24 24" className="our-board-object-handle-icon">
              <path
                d="M5 5l14 14M13 19h6v-6M5 13V5h8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </>
      ) : null}
    </div>
  );
}
