import { Button } from "@/components/ui/button";
import { BOARDS_CONTENT } from "../constants/boards-content";

export type BoardConflictNoticeProps = {
  onReload: () => void;
};

/** Shown when a board revision precondition is stale; offers a fresh load. */
export function BoardConflictNotice({ onReload }: BoardConflictNoticeProps) {
  return (
    <div
      role="alert"
      className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
    >
      <div className="flex flex-col gap-1">
        <p className="font-serif text-label font-semibold text-foreground">
          {BOARDS_CONTENT.conflictTitle}
        </p>
        <p className="text-meta text-ink-2">{BOARDS_CONTENT.conflictDescription}</p>
      </div>
      <div>
        <Button type="button" variant="secondary" onClick={onReload}>
          {BOARDS_CONTENT.conflictReload}
        </Button>
      </div>
    </div>
  );
}
