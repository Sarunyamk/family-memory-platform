import { Badge } from "@/components/ui/badge";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView } from "../types";
import { resolveBoardThemeOption } from "../utils/board-theme";
import { formatBoardDate } from "../utils/format-board-date";

export type BoardDetailSummaryProps = {
  board: BoardDetailView;
  timezone: string;
};

/** Board metadata, theme, counts, and lifecycle status in the detail overlay. */
export function BoardDetailSummary({ board, timezone }: BoardDetailSummaryProps) {
  const theme = resolveBoardThemeOption(board.theme);
  return (
    <section aria-labelledby="board-summary-title" className="our-board-detail-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-meta font-medium text-primary">{BOARDS_CONTENT.familyBoardsHeading}</p>
          <h3 id="board-summary-title" className="font-serif text-h3 font-semibold text-foreground">
            {board.name}
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={board.archived ? "warning" : "success"}>
            {board.archived ? BOARDS_CONTENT.statusArchived : BOARDS_CONTENT.statusActive}
          </Badge>
          {board.archived ? (
            <Badge tone="neutral">{BOARDS_CONTENT.archivedReadOnlyBadge}</Badge>
          ) : null}
        </div>
      </div>
      <p className="mt-2 text-body text-ink-2">
        {board.description ?? BOARDS_CONTENT.noDescription}
      </p>
      <dl className="our-board-meta-list mt-4">
        <div className="our-board-meta-row">
          <dt>{BOARDS_CONTENT.themeLabel}</dt>
          <dd>{`${theme.label} · ${theme.tagline}`}</dd>
        </div>
        <div className="our-board-meta-row">
          <dt>{BOARDS_CONTENT.creatorPrefix}</dt>
          <dd>{board.creator.displayName}</dd>
        </div>
        <div className="our-board-meta-row">
          <dt>{BOARDS_CONTENT.sheetMetaLabel}</dt>
          <dd>{`${board.sheet.width} × ${board.sheet.height}`}</dd>
        </div>
        <div className="our-board-meta-row">
          <dt>{BOARDS_CONTENT.sheetContentsLabel}</dt>
          <dd>
            {`${board.counts.objects} ${BOARDS_CONTENT.objectCountSuffix} · ${board.counts.images} ${BOARDS_CONTENT.imageCountSuffix}`}
          </dd>
        </div>
        <div className="our-board-meta-row">
          <dt>{BOARDS_CONTENT.createdPrefix}</dt>
          <dd>{formatBoardDate(board.createdAt, timezone)}</dd>
        </div>
        <div className="our-board-meta-row">
          <dt>{BOARDS_CONTENT.updatedPrefix}</dt>
          <dd>{formatBoardDate(board.updatedAt, timezone)}</dd>
        </div>
      </dl>
    </section>
  );
}
