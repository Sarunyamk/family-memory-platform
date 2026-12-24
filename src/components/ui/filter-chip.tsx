import type { ReactNode } from "react";
import {
  FILTER_CHIP_BASE_CLASSES,
  FILTER_CHIP_STATE_CLASSES,
} from "@/lib/constants/ui/filter-chip";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type FilterChipProps = {
  pressed: boolean;
  onClick?: () => void;
  children: ReactNode;
};

/** Interactive filter chip with a 48px touch target and aria-pressed state. */
export function FilterChip({ pressed, onClick, children }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={joinClassNames(
        FILTER_CHIP_BASE_CLASSES,
        pressed ? FILTER_CHIP_STATE_CLASSES.pressed : FILTER_CHIP_STATE_CLASSES.unpressed,
      )}
    >
      {children}
    </button>
  );
}
