"use client";

import { Button } from "@/components/ui/button";
import { BOARDS_CONTENT } from "../constants/boards-content";

export type BoardConflictNoticeProps = {
  title?: string;
  description?: string;
  reloadLabel?: string;
  onReload: () => void;
};

/** Shown when a revision precondition is stale; offers a fresh load. */
export function BoardConflictNotice({
  title = BOARDS_CONTENT.conflictTitle,
  description = BOARDS_CONTENT.conflictDescription,
  reloadLabel = BOARDS_CONTENT.conflictReload,
  onReload,
}: BoardConflictNoticeProps) {
  return (
    <div
      role="alert"
      className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
    >
      <div className="flex flex-col gap-1">
        <p className="font-serif text-label font-semibold text-foreground">{title}</p>
        <p className="text-meta text-ink-2">{description}</p>
      </div>
      <div>
        <Button type="button" variant="secondary" onClick={onReload}>
          {reloadLabel}
        </Button>
      </div>
    </div>
  );
}
