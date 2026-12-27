"use client";

import { useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_LIFE_BOOK_CONTENT } from "../constants/member-life-book-content";
import { useMemberLifeBookReader } from "../hooks/use-member-life-book-reader";
import type { LifeBookMemoryView } from "../types";

export type MemberLifeBookReaderProps = {
  familyId: string;
  memories: readonly LifeBookMemoryView[];
};

/**
 * Optional paged Life Book reader with CSS-3D page curls and a closing cover.
 * The card list in the Life Book section stays available as the fallback and
 * keyboard/touch-friendly alternative; reduced motion changes pages instantly.
 */
export function MemberLifeBookReader({ familyId, memories }: MemberLifeBookReaderProps) {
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
      className="flex flex-col gap-3 rounded-xl border border-gold-soft/70 bg-gold-pale/30 p-4"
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
      <div className="our-life-book-stage mx-auto w-full max-w-[620px] overflow-hidden">
        <div
          data-life-book-open={reader.coverOpen ? "true" : "false"}
          className="our-life-book relative min-h-[236px]"
        >
          {reader.open ? (
            <div className="our-life-book-pages relative">
              <article
                key={`${memory.memoryId}-${reader.turnNonce}`}
                data-life-book-page="true"
                data-life-book-turn={reader.turnDirection ?? "idle"}
                className={joinClassNames(
                  "our-life-book-page member-book-page relative flex min-h-[236px] flex-col gap-3 overflow-hidden rounded-xl border p-5 shadow-card",
                  turnClass,
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{memory.eventDateLabel}</Badge>
                  {memory.archived ? (
                    <Badge tone="warning">{MEMBER_LIFE_BOOK_CONTENT.readerArchivedBadge}</Badge>
                  ) : null}
                </div>
                <h4 className="font-serif text-h3 font-semibold text-foreground">{memory.title}</h4>
                {memory.likeSummary ? (
                  <p className="text-meta text-muted">{memory.likeSummary}</p>
                ) : null}
                <div className="mt-auto pt-2">
                  <ButtonLink
                    href={`/families/${familyId}/memories/${memory.memoryId}`}
                    variant="secondary"
                  >
                    {MEMBER_LIFE_BOOK_CONTENT.readerDetailLink}
                  </ButtonLink>
                </div>
              </article>
            </div>
          ) : (
            <div aria-hidden="true" className="min-h-[236px]" />
          )}
          <div
            aria-hidden={reader.coverOpen ? "true" : undefined}
            data-life-book-cover="true"
            className="our-life-book-cover pointer-events-none absolute inset-0"
          >
            <div className="our-life-book-cover-surface flex h-full min-h-[236px] flex-col items-center justify-center gap-2 p-6 text-center">
              <span className="text-meta font-medium text-primary">
                {MEMBER_LIFE_BOOK_CONTENT.readerCoverEyebrow}
              </span>
              <span className="font-serif text-h2 font-semibold text-foreground">
                {MEMBER_LIFE_BOOK_CONTENT.readerTitle}
              </span>
              <span className="text-meta text-muted">
                {`${MEMBER_LIFE_BOOK_CONTENT.readerCountPrefix} ${memories.length} ${MEMBER_LIFE_BOOK_CONTENT.readerCountSuffix}`}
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
    </div>
  ) : null;
}
