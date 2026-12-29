"use client";

import { useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { MediaImage } from "@/features/media/components/media-image";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_LIFE_BOOK_CONTENT } from "../constants/member-life-book-content";
import { useMemberLifeBookReader } from "../hooks/use-member-life-book-reader";
import type { LifeBookMemoryView } from "../types";

export type MemberLifeBookReaderProps = {
  familyId: string;
  memories: readonly LifeBookMemoryView[];
  memberName?: string;
};

function BookOrnament({ className = "h-10 w-20" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 60"
      className={joinClassNames("our-life-book-ornament shrink-0 text-gold-decor", className)}
      fill="none"
    >
      <path d="M60 55V24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M60 37C49 37 40 30 36 20c11 0 21 6 24 17Z" fill="currentColor" opacity="0.55" />
      <path d="M60 37c11 0 20-7 24-17-11 0-21 6-24 17Z" fill="currentColor" opacity="0.72" />
      <path d="M60 26C53 20 51 12 53 5c6 4 9 11 7 21Z" fill="currentColor" opacity="0.85" />
      <path d="M60 26c7-6 9-14 7-21-6 4-9 11-7 21Z" fill="currentColor" opacity="0.45" />
      <path
        d="M45 56h30"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

function BookPagePlate({ memberName }: { memberName?: string }) {
  return (
    <div className="our-life-book-plate flex h-full min-h-[160px] w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-gold-soft/60 bg-gold-pale/45 p-4 text-center">
      <BookOrnament className="h-9 w-16" />
      <span className="text-meta font-semibold uppercase tracking-[0.16em] text-primary">
        {MEMBER_LIFE_BOOK_CONTENT.readerCoverEyebrow}
      </span>
      {memberName ? (
        <span className="font-serif text-h3 font-semibold text-foreground">{memberName}</span>
      ) : null}
      <span className="text-meta text-muted">{MEMBER_LIFE_BOOK_CONTENT.readerCoverTagline}</span>
    </div>
  );
}

/**
 * Life Book as a hardcover book: a closed cover that opens in CSS-3D and an
 * open two-page spread (single-column on small screens) with a page-curl
 * transition. The card list in the Life Book section stays available as the
 * fallback and keyboard/touch-friendly alternative; reduced motion changes
 * pages and opening/closing instantly.
 */
export function MemberLifeBookReader({
  familyId,
  memories,
  memberName,
}: MemberLifeBookReaderProps) {
  const reduceMotion = useReducedMotion();
  const reader = useMemberLifeBookReader(memories.length, Boolean(reduceMotion));
  const memory = memories[reader.pageIndex];
  const turnClass =
    reader.turnDirection === "next"
      ? "our-life-book-page--next"
      : reader.turnDirection === "prev"
        ? "our-life-book-page--prev"
        : null;
  const readerState = reader.closing ? "closing" : reader.open ? "open" : "closed";

  return memories.length > 0 && memory ? (
    <div
      data-member-life-book-reader="true"
      data-life-book-state={readerState}
      className="flex flex-col gap-3 rounded-[22px] border border-gold-soft/70 bg-gold-pale/25 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-serif text-h3 font-semibold text-foreground">
            {MEMBER_LIFE_BOOK_CONTENT.readerTitle}
          </h3>
          <p className="text-meta text-muted">{MEMBER_LIFE_BOOK_CONTENT.readerHint}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={reader.closing}
          aria-expanded={reader.open}
          onClick={reader.open ? reader.closeBook : reader.openBook}
        >
          {reader.open ? MEMBER_LIFE_BOOK_CONTENT.readerClose : MEMBER_LIFE_BOOK_CONTENT.readerOpen}
        </Button>
      </div>
      <div className="our-life-book-stage mx-auto w-full max-w-[760px] overflow-hidden">
        <div
          data-life-book-open={reader.coverOpen ? "true" : "false"}
          className="our-life-book relative min-h-[430px]"
        >
          {reader.open ? (
            <div className="our-life-book-pages relative">
              <article
                key={`${memory.memoryId}-${reader.turnNonce}`}
                data-life-book-page="true"
                data-life-book-turn={reader.turnDirection ?? "idle"}
                className={joinClassNames(
                  "our-life-book-page member-book-page relative min-h-[430px] overflow-hidden rounded-xl border shadow-card",
                  turnClass,
                )}
              >
                <div
                  data-life-book-spread="true"
                  className="our-life-book-spread relative grid min-h-[430px]"
                >
                  <div
                    data-life-book-left="true"
                    className="our-life-book-left relative flex flex-col justify-between gap-3 p-4 sm:p-5"
                  >
                    <div
                      data-life-book-cover-frame={memory.coverMediaId ? "true" : "false"}
                      className="our-life-book-cover-frame relative flex min-h-[160px] flex-1 overflow-hidden rounded-lg border border-gold-soft/60 bg-gold-pale/50"
                    >
                      {memory.coverMediaId ? (
                        <MediaImage
                          familyId={familyId}
                          mediaId={memory.coverMediaId}
                          variant="preview"
                          alt={`${MEMBER_LIFE_BOOK_CONTENT.readerSpreadPhotoAltPrefix} ${memory.title}`}
                          className="h-full w-full object-cover"
                          fallback={<BookPagePlate memberName={memberName} />}
                        />
                      ) : (
                        <BookPagePlate memberName={memberName} />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{memory.eventDateLabel}</Badge>
                      {memory.archived ? (
                        <Badge tone="warning">{MEMBER_LIFE_BOOK_CONTENT.readerArchivedBadge}</Badge>
                      ) : null}
                    </div>
                  </div>
                  <div
                    data-life-book-right="true"
                    className="our-life-book-right relative flex flex-col gap-3 p-5"
                  >
                    <span className="text-meta font-semibold uppercase tracking-[0.16em] text-primary">
                      {MEMBER_LIFE_BOOK_CONTENT.readerSpreadMemoLabel}
                    </span>
                    <h4 className="font-serif text-h2 font-semibold leading-snug text-foreground">
                      {memory.title}
                    </h4>
                    {memory.likeSummary ? (
                      <p className="text-meta text-muted">{memory.likeSummary}</p>
                    ) : null}
                    <span aria-hidden="true" className="our-life-book-page-rule" />
                    <p className="text-body text-ink-2">
                      {MEMBER_LIFE_BOOK_CONTENT.readerCoverTagline}
                    </p>
                    <div className="mt-auto pt-2">
                      <ButtonLink
                        href={`/families/${familyId}/memories/${memory.memoryId}`}
                        variant="secondary"
                      >
                        {MEMBER_LIFE_BOOK_CONTENT.readerDetailLink}
                      </ButtonLink>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-meta text-muted">
                      <span>{MEMBER_LIFE_BOOK_CONTENT.readerCoverEyebrow}</span>
                      <span>
                        {`${MEMBER_LIFE_BOOK_CONTENT.readerPagePrefix} ${reader.pageIndex + 1} ${MEMBER_LIFE_BOOK_CONTENT.readerPageMiddle} ${memories.length}`}
                      </span>
                    </div>
                  </div>
                  <span aria-hidden="true" className="our-life-book-gutter" />
                  <span aria-hidden="true" className="our-life-book-ribbon" />
                </div>
              </article>
            </div>
          ) : (
            <div aria-hidden="true" className="min-h-[430px]" />
          )}
          <div
            aria-hidden={reader.coverOpen ? "true" : undefined}
            data-life-book-cover="true"
            className="our-life-book-cover pointer-events-none absolute inset-0"
          >
            <div className="our-life-book-cover-surface our-life-book-cover-panel flex h-full min-h-[430px] flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[22px] p-6 text-center sm:p-8">
              <span aria-hidden="true" className="our-life-book-spine" />
              <span aria-hidden="true" className="our-life-book-cover-border" />
              <BookOrnament className="h-12 w-24" />
              <span className="text-meta font-semibold uppercase tracking-[0.18em] text-primary">
                {MEMBER_LIFE_BOOK_CONTENT.readerCoverEyebrow}
              </span>
              <span className="font-serif text-h1 font-semibold text-foreground sm:text-display">
                {MEMBER_LIFE_BOOK_CONTENT.readerTitle}
              </span>
              {memberName ? (
                <span className="font-serif text-h3 text-ink-2">
                  {`${MEMBER_LIFE_BOOK_CONTENT.readerCoverMemberPrefix} ${memberName}`}
                </span>
              ) : null}
              <span className="text-meta text-muted">
                {`${MEMBER_LIFE_BOOK_CONTENT.readerCountPrefix} ${memories.length} ${MEMBER_LIFE_BOOK_CONTENT.readerCountSuffix}`}
              </span>
              <span className="our-life-book-cover-tagline mt-1 max-w-sm text-meta text-primary">
                {MEMBER_LIFE_BOOK_CONTENT.readerCoverTagline}
              </span>
            </div>
          </div>
        </div>
      </div>
      {reader.open ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={reader.isFirst || reader.closing}
            onClick={reader.goPrevious}
          >
            {MEMBER_LIFE_BOOK_CONTENT.readerPrevious}
          </Button>
          <p role="status" aria-live="polite" className="text-meta font-medium text-muted">
            {`${MEMBER_LIFE_BOOK_CONTENT.readerPagePrefix} ${reader.pageIndex + 1} ${MEMBER_LIFE_BOOK_CONTENT.readerPageMiddle} ${memories.length}`}
          </p>
          <Button
            type="button"
            variant="secondary"
            disabled={reader.isLast || reader.closing}
            onClick={reader.goNext}
          >
            {MEMBER_LIFE_BOOK_CONTENT.readerNext}
          </Button>
        </div>
      ) : null}
      {reader.open && reader.isLast ? (
        <p data-life-book-final-note="true" className="our-life-book-final-note" role="note">
          <span className="our-life-book-final-note__kicker">
            {MEMBER_LIFE_BOOK_CONTENT.readerFinalKicker}
          </span>
          <span className="our-life-book-final-note__title">
            {MEMBER_LIFE_BOOK_CONTENT.readerFinalTitle}
          </span>
          <span className="our-life-book-final-note__body">
            {MEMBER_LIFE_BOOK_CONTENT.readerFinalNote}
          </span>
        </p>
      ) : null}
    </div>
  ) : null;
}
