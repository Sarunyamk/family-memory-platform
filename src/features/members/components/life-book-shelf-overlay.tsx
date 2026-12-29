"use client";

import { useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/features/media/components/media-image";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { LIFE_BOOK_SHELF_CONTENT } from "../constants/life-book-shelf-content";
import { useLifeBookShelfReader } from "../hooks/use-life-book-shelf-reader";
import type { LifeBookMemoryView, LifeBookShelfBook } from "../types";
import {
  buildLifeBookColorDataAttributes,
  buildLifeBookColorStyle,
} from "../utils/life-book-color";

export type LifeBookShelfOverlayProps = {
  familyId: string;
  book: LifeBookShelfBook;
  onClose: () => void;
};

function BookOrnament() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 60"
      className="our-shelf-ornament h-10 w-20 text-gold-decor"
      fill="none"
    >
      <path d="M60 55V24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M60 37C49 37 40 30 36 20c11 0 21 6 24 17Z" fill="currentColor" opacity="0.55" />
      <path d="M60 37c11 0 20-7 24-17-11 0-21 6-24 17Z" fill="currentColor" opacity="0.72" />
      <path d="M60 26C53 20 51 12 53 5c6 4 9 11 7 21Z" fill="currentColor" opacity="0.85" />
      <path d="M60 26c7-6 9-14 7-21-6 4-9 11-7 21Z" fill="currentColor" opacity="0.45" />
    </svg>
  );
}

function ShelfPagePhoto({
  familyId,
  memory,
  memberName,
}: {
  familyId: string;
  memory?: LifeBookMemoryView;
  memberName: string;
}) {
  const fallback = (
    <span className="our-shelf-photo-fallback">
      <BookOrnament />
      <span className="text-meta font-semibold uppercase tracking-[0.16em] text-primary">
        {LIFE_BOOK_SHELF_CONTENT.coverEyebrow}
      </span>
      <span className="font-serif text-h3 font-semibold text-foreground">{memberName}</span>
    </span>
  );
  return (
    <div
      className="our-shelf-photo relative overflow-hidden"
      data-has-photo={memory?.coverMediaId ? "true" : "false"}
    >
      {memory?.coverMediaId ? (
        <MediaImage
          familyId={familyId}
          mediaId={memory.coverMediaId}
          variant="preview"
          alt={`ภาพประกอบความทรงจำ: ${memory.title}`}
          className="h-full w-full object-cover"
          fallback={fallback}
        />
      ) : (
        fallback
      )}
    </div>
  );
}

function ShelfLeftPage({
  familyId,
  memberName,
  memory,
  pageIndex,
}: {
  familyId: string;
  memberName: string;
  memory?: LifeBookMemoryView;
  pageIndex: number;
}) {
  return (
    <>
      <span className="our-shelf-page-kicker">{LIFE_BOOK_SHELF_CONTENT.pageKicker}</span>
      <ShelfPagePhoto familyId={familyId} memory={memory} memberName={memberName} />
      <p className="our-shelf-photo-caption">{memory?.eventDateLabel ?? memberName}</p>
      <span className="our-shelf-page-number">{pageIndex * 2 + 1}</span>
    </>
  );
}

function ShelfRightPage({
  familyId,
  memory,
  interactive,
}: {
  familyId: string;
  memory?: LifeBookMemoryView;
  interactive: boolean;
}) {
  return memory ? (
    <>
      <span className="our-shelf-page-kicker">{LIFE_BOOK_SHELF_CONTENT.memoLabel}</span>
      <h3 className="our-shelf-page-title">{memory.title}</h3>
      <div className="our-shelf-page-meta">
        <span>{memory.eventDateLabel}</span>
        {memory.archived ? (
          <span className="our-shelf-badge">{LIFE_BOOK_SHELF_CONTENT.archivedBadge}</span>
        ) : null}
      </div>
      {memory.likeSummary ? <p className="our-shelf-page-body">{memory.likeSummary}</p> : null}
      <a
        href={`/families/${familyId}/memories/${memory.memoryId}`}
        className="our-shelf-detail-link"
        tabIndex={interactive ? undefined : -1}
      >
        {LIFE_BOOK_SHELF_CONTENT.detailLink}
      </a>
    </>
  ) : (
    <>
      <span className="our-shelf-page-kicker">{LIFE_BOOK_SHELF_CONTENT.memoLabel}</span>
      <h3 className="our-shelf-page-title">{LIFE_BOOK_SHELF_CONTENT.emptyBookTitle}</h3>
      <p className="our-shelf-page-body">{LIFE_BOOK_SHELF_CONTENT.emptyBookBody}</p>
      <a
        href={`/families/${familyId}/memories/new`}
        className="our-shelf-detail-link"
        tabIndex={interactive ? undefined : -1}
      >
        {LIFE_BOOK_SHELF_CONTENT.addMemoryCta}
      </a>
    </>
  );
}

/**
 * Full-screen Life Book overlay opened from the Family Life Book Shelf.
 * Pure CSS 3D cover/page-turn book with swipe/buttons/keyboard, synthesized
 * sound toggle, and reduced-motion instant page changes (M6.8 / ADR-0128).
 */
export function LifeBookShelfOverlay({ familyId, book, onClose }: LifeBookShelfOverlayProps) {
  const reduceMotion = useReducedMotion();
  const reader = useLifeBookShelfReader({
    book,
    reduceMotion: Boolean(reduceMotion),
    onClose,
  });
  const baseLeft = book.memories[reader.baseLeftIndex];
  const baseRight = book.memories[reader.baseRightIndex];
  const leafFront = book.memories[reader.leafFrontIndex];
  const leafBack = book.memories[reader.leafBackIndex];
  const countLabel = `${book.memories.length} ${LIFE_BOOK_SHELF_CONTENT.memoryCountSuffix}`;
  const coverColorAttributes = buildLifeBookColorDataAttributes(book.lifeBookColor);
  const coverColorStyle = buildLifeBookColorStyle(book.lifeBookColor);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="life-book-shelf-dialog-title"
      className="our-shelf-overlay"
    >
      <span aria-hidden="true" className="our-shelf-overlay-spot" />
      <div className="our-shelf-overlay-top">
        <h2 id="life-book-shelf-dialog-title" className="our-shelf-overlay-brand">
          {`Life Book · ${book.nickname}`}
        </h2>
        <span className="flex-1" />
        <button type="button" className="our-shelf-pill" onClick={reader.toggleSound}>
          {reader.soundOn
            ? LIFE_BOOK_SHELF_CONTENT.soundOnLabel
            : LIFE_BOOK_SHELF_CONTENT.soundOffLabel}
        </button>
        <button type="button" className="our-shelf-pill" onClick={onClose}>
          {LIFE_BOOK_SHELF_CONTENT.backToShelf}
        </button>
      </div>
      <div className="our-shelf-stage">
        <div className="our-shelf-scene">
          <div
            className="our-shelf-book"
            data-cover-open={reader.coverOpen ? "true" : "false"}
            data-has-memories={reader.hasMemories ? "true" : "false"}
          >
            <span aria-hidden="true" className="our-shelf-board" />
            <div
              className="our-shelf-spread"
              onPointerDown={reader.handlePointerDown}
              onPointerMove={reader.handlePointerMove}
              onPointerUp={reader.handlePointerUp}
              onPointerCancel={reader.handlePointerCancel}
              onClick={reader.handleSpreadClick}
            >
              <div className="our-shelf-page our-shelf-page-left">
                <ShelfLeftPage
                  familyId={familyId}
                  memberName={book.nickname}
                  memory={baseLeft}
                  pageIndex={reader.baseLeftIndex}
                />
              </div>
              <div className="our-shelf-page our-shelf-page-right">
                <ShelfRightPage familyId={familyId} memory={baseRight} interactive />
                <span className="our-shelf-page-number">{reader.baseRightIndex * 2 + 2}</span>
              </div>
              <span aria-hidden="true" className="our-shelf-gutter" />
              <span aria-hidden="true" className="our-shelf-spread-shade" />
              {reader.leaf ? (
                <div
                  aria-hidden="true"
                  className={joinClassNames(
                    "our-shelf-leaf",
                    reader.leaf.animating ? "our-shelf-leaf--animated" : null,
                  )}
                  style={reader.leafStyle}
                >
                  <div className="our-shelf-leaf-face our-shelf-leaf-front">
                    <ShelfRightPage familyId={familyId} memory={leafFront} interactive={false} />
                    <span className="our-shelf-page-number">{reader.leafFrontIndex * 2 + 2}</span>
                  </div>
                  <div className="our-shelf-leaf-face our-shelf-leaf-back">
                    <ShelfLeftPage
                      familyId={familyId}
                      memberName={book.nickname}
                      memory={leafBack}
                      pageIndex={reader.leafBackIndex}
                    />
                  </div>
                </div>
              ) : null}
            </div>
            <span aria-hidden="true" className="our-shelf-ribbon" />
            <button
              type="button"
              className="our-shelf-cover"
              onClick={reader.handleCoverClick}
              tabIndex={reader.coverOpen ? -1 : 0}
            >
              <span
                className="our-shelf-cover-face our-shelf-cover-front"
                {...coverColorAttributes}
                style={coverColorStyle}
              >
                <span className="our-shelf-cover-spine" aria-hidden="true" />
                <span className="our-shelf-cover-inner">
                  <span className="our-shelf-cover-eyebrow">
                    {LIFE_BOOK_SHELF_CONTENT.coverEyebrow}
                  </span>
                  <BookOrnament />
                  <span className="our-shelf-cover-title">
                    {LIFE_BOOK_SHELF_CONTENT.coverTitle}
                  </span>
                  <span className="our-shelf-cover-member">
                    {`${LIFE_BOOK_SHELF_CONTENT.coverMemberPrefix} ${book.nickname}`}
                  </span>
                  <span className="our-shelf-cover-count">{countLabel}</span>
                  <span className="our-shelf-cover-tagline">
                    {LIFE_BOOK_SHELF_CONTENT.coverTagline}
                  </span>
                  <span className="our-shelf-cover-hint">{LIFE_BOOK_SHELF_CONTENT.coverHint}</span>
                </span>
              </span>
              <span className="our-shelf-cover-face our-shelf-cover-back" />
            </button>
          </div>
        </div>
        <div className="our-shelf-controls">
          <Button
            type="button"
            variant="secondary"
            disabled={!reader.coverOpen || reader.isFirst || reader.leaf !== null}
            onClick={reader.goPrev}
          >
            ← {LIFE_BOOK_SHELF_CONTENT.previousPage}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={reader.coverOpen ? reader.closeBook : reader.openBook}
          >
            {reader.coverOpen
              ? LIFE_BOOK_SHELF_CONTENT.closeBook
              : LIFE_BOOK_SHELF_CONTENT.openBook}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!reader.coverOpen || reader.isLast || reader.leaf !== null}
            onClick={reader.goNext}
          >
            {LIFE_BOOK_SHELF_CONTENT.nextPage} →
          </Button>
          <p role="status" aria-live="polite" className="our-shelf-status">
            {reader.pageStatus}
          </p>
        </div>
        {reader.coverOpen && reader.hasMemories && reader.isLast && !reader.leaf ? (
          <p
            data-shelf-final-note="true"
            className="our-shelf-final-note our-life-book-final-note"
            role="note"
          >
            {LIFE_BOOK_SHELF_CONTENT.finalNote}
          </p>
        ) : null}
        <p className="our-shelf-drag-hint">{LIFE_BOOK_SHELF_CONTENT.dragHint}</p>
      </div>
    </div>
  );
}
