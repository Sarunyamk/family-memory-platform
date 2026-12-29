"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button-link";
import { MediaImage } from "@/features/media/components/media-image";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { LIFE_BOOK_SHELF_CONTENT } from "../constants/life-book-shelf-content";
import { useLifeBookShelf } from "../hooks/use-life-book-shelf";
import type { LifeBookShelfBook } from "../types";
import {
  buildLifeBookColorDataAttributes,
  buildLifeBookColorStyle,
} from "../utils/life-book-color";
import {
  formatShelfBookCount,
  resolveShelfBookInitial,
  resolveShelfPaletteClass,
  resolveShelfSizeClass,
  shelfBookAriaPressed,
  splitLifeBookShelfRows,
} from "../utils/life-book-shelf";
import { LifeBookShelfOverlay } from "./life-book-shelf-overlay";

function ShelfBookCoverArt({ familyId, book }: { familyId: string; book: LifeBookShelfBook }) {
  const initial = resolveShelfBookInitial(book.nickname);
  const fallback = (
    <span aria-hidden="true" className="our-shelf-cover-monogram">
      {initial}
    </span>
  );
  return (
    <span className="our-shelf-cover-art" aria-hidden="true">
      {book.displayImage.mediaId ? (
        <MediaImage
          familyId={familyId}
          mediaId={book.displayImage.mediaId}
          variant="thumbnail"
          alt=""
          className="h-full w-full object-cover"
          fallback={fallback}
          loading="lazy"
        />
      ) : (
        fallback
      )}
    </span>
  );
}

function ShelfBookButton({
  familyId,
  book,
  index,
  pulled,
  onSelect,
}: {
  familyId: string;
  book: LifeBookShelfBook;
  index: number;
  pulled: boolean;
  onSelect: () => void;
}) {
  const countLabel = formatShelfBookCount(book.memories.length);
  const colorAttributes = buildLifeBookColorDataAttributes(book.lifeBookColor);
  const colorStyle = buildLifeBookColorStyle(book.lifeBookColor);
  return (
    <button
      type="button"
      className={joinClassNames(
        "our-shelf-slot",
        resolveShelfPaletteClass(index),
        resolveShelfSizeClass(index),
        book.memories.length === 0 ? "our-shelf-slot--blank" : null,
      )}
      data-pulled={shelfBookAriaPressed(pulled)}
      data-life-status={book.lifeStatus}
      {...colorAttributes}
      style={colorStyle}
      onClick={onSelect}
    >
      <span className="our-shelf-book-box">
        <span className="our-shelf-book-face our-shelf-book-cover">
          <ShelfBookCoverArt familyId={familyId} book={book} />
          <span className="our-shelf-book-name">{book.nickname}</span>
          <span className="our-shelf-book-count">{countLabel}</span>
        </span>
        <span className="our-shelf-book-face our-shelf-book-cover-back" />
        <span className="our-shelf-book-face our-shelf-book-spine">
          <span className="our-shelf-spine-text">{`${book.nickname} · ${countLabel}`}</span>
        </span>
        <span className="our-shelf-book-face our-shelf-book-pages" />
        <span className="our-shelf-book-face our-shelf-book-top" />
        <span className="our-shelf-book-face our-shelf-book-bottom" />
      </span>
    </button>
  );
}

function ShelfRow({
  familyId,
  books,
  startIndex,
  tierLabel,
  pulledMemberId,
  onSelect,
}: {
  familyId: string;
  books: readonly LifeBookShelfBook[];
  startIndex: number;
  tierLabel: string;
  pulledMemberId: string | null;
  onSelect: (memberId: string) => void;
}) {
  return (
    <div className="our-shelf-tier" role="group" aria-label={tierLabel}>
      <div className="our-shelf-books">
        {books.map((book, index) => (
          <ShelfBookButton
            key={book.memberId}
            familyId={familyId}
            book={book}
            index={startIndex + index}
            pulled={pulledMemberId === book.memberId}
            onSelect={() => onSelect(book.memberId)}
          />
        ))}
      </div>
      <span aria-hidden="true" className="our-shelf-plank" />
    </div>
  );
}

export type LifeBookShelfProps = {
  familyId: string;
  books: readonly LifeBookShelfBook[];
};

/**
 * Family-level Life Book Shelf (M6.8): every active Member is one spine-only
 * book on a two-tier warm-lit wooden shelf. Desktop hover/focus and touch tap
 * pull the book out to reveal its cover; selecting opens the full-screen book.
 */
export function LifeBookShelf({ familyId, books }: LifeBookShelfProps) {
  const shelf = useLifeBookShelf(books);
  const [rowOne, rowTwo] = splitLifeBookShelfRows(books);
  const pulledBook = books.find((book) => book.memberId === shelf.pulledMemberId) ?? null;
  const hasBooks = books.length > 0;

  return (
    <section className="flex flex-col gap-5" aria-labelledby="life-book-shelf-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-meta font-medium text-primary">{LIFE_BOOK_SHELF_CONTENT.eyebrow}</p>
          <h1
            id="life-book-shelf-heading"
            className="font-serif text-h1 font-semibold text-foreground sm:text-display"
          >
            {LIFE_BOOK_SHELF_CONTENT.title}
          </h1>
          <p className="max-w-2xl text-body-large text-ink-2">
            {LIFE_BOOK_SHELF_CONTENT.description}
          </p>
        </div>
        <ButtonLink href={`/families/${familyId}/memories/new`} variant="primary">
          {LIFE_BOOK_SHELF_CONTENT.addMemoryCta}
        </ButtonLink>
      </div>

      {hasBooks ? (
        <div className="our-shelf" onClick={shelf.handleShelfClick} role="presentation">
          <div className="our-shelf-unit" aria-label={LIFE_BOOK_SHELF_CONTENT.shelfAriaLabel}>
            <ShelfRow
              familyId={familyId}
              books={rowOne}
              startIndex={0}
              tierLabel={LIFE_BOOK_SHELF_CONTENT.tierOneLabel}
              pulledMemberId={shelf.pulledMemberId}
              onSelect={shelf.handleBookClick}
            />
            <ShelfRow
              familyId={familyId}
              books={rowTwo}
              startIndex={rowOne.length}
              tierLabel={LIFE_BOOK_SHELF_CONTENT.tierTwoLabel}
              pulledMemberId={shelf.pulledMemberId}
              onSelect={shelf.handleBookClick}
            />
          </div>
          <p className="our-shelf-hint">
            <span className="our-shelf-hint-desktop">{LIFE_BOOK_SHELF_CONTENT.hintDesktop}</span>
            <span className="our-shelf-hint-mobile">{LIFE_BOOK_SHELF_CONTENT.hintMobile}</span>
          </p>
          <p role="status" aria-live="polite" className="sr-only">
            {pulledBook
              ? `${LIFE_BOOK_SHELF_CONTENT.shelfLiveRegionPrefix} ${pulledBook.nickname}`
              : ""}
          </p>
        </div>
      ) : (
        <EmptyState
          illustration={<AtteeMascot size="md" state="empty" className="mx-auto" />}
          title={LIFE_BOOK_SHELF_CONTENT.emptyTitle}
          description={LIFE_BOOK_SHELF_CONTENT.emptyDescription}
          action={
            <ButtonLink href={`/families/${familyId}/members`} variant="primary">
              {LIFE_BOOK_SHELF_CONTENT.emptyAction}
            </ButtonLink>
          }
        />
      )}

      {shelf.selectedBook ? (
        <LifeBookShelfOverlay
          key={shelf.selectedBook.memberId}
          familyId={familyId}
          book={shelf.selectedBook}
          onClose={shelf.closeOverlay}
        />
      ) : null}
    </section>
  );
}
