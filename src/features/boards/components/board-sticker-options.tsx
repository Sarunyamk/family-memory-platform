"use client";

import {
  BOARD_STICKER_ASSET_IDS,
  type BoardStickerAssetId,
} from "@/domain/constants/board-objects";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { resolveBoardStickerLabel, resolveBoardStickerPaths } from "../utils/board-sticker";

export type BoardStickerOptionsProps = {
  value: string;
  legend?: string;
  disabled?: boolean;
  onChange: (assetId: BoardStickerAssetId) => void;
};

/** Shared free sticker catalog picker used by add + edit forms. */
export function BoardStickerOptions({
  value,
  legend,
  disabled = false,
  onChange,
}: BoardStickerOptionsProps) {
  const fieldset = (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      {legend ? <legend className="text-label font-medium text-foreground">{legend}</legend> : null}
      <div className="our-board-sticker-options">
        {BOARD_STICKER_ASSET_IDS.map((assetId) => {
          const selected = value === assetId;
          const label = resolveBoardStickerLabel(assetId);
          const paths = resolveBoardStickerPaths(assetId);
          return (
            <button
              key={assetId}
              type="button"
              className={joinClassNames(
                "our-board-sticker-option",
                selected && "our-board-sticker-option--selected",
              )}
              aria-label={label}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(assetId)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {paths.map((path, index) => (
                  <path
                    key={`${path.slice(0, 10)}-${index}`}
                    d={path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
              </svg>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
  return fieldset;
}
