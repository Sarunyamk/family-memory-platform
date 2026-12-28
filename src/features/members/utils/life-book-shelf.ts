import { LIFE_BOOK_SHELF_CONTENT } from "../constants/life-book-shelf-content";

const PALETTE_CLASSES = [
  "our-shelf-palette-1",
  "our-shelf-palette-2",
  "our-shelf-palette-3",
  "our-shelf-palette-4",
  "our-shelf-palette-5",
  "our-shelf-palette-6",
] as const;

const SIZE_CLASSES = [
  "our-shelf-size-1",
  "our-shelf-size-2",
  "our-shelf-size-3",
  "our-shelf-size-4",
] as const;

export function splitLifeBookShelfRows<T>(
  items: readonly T[],
): readonly [readonly T[], readonly T[]] {
  const middle = Math.ceil(items.length / 2);
  return [items.slice(0, middle), items.slice(middle)];
}

export function resolveShelfPaletteClass(index: number): string {
  return PALETTE_CLASSES[index % PALETTE_CLASSES.length] ?? PALETTE_CLASSES[0];
}

export function resolveShelfSizeClass(index: number): string {
  return SIZE_CLASSES[index % SIZE_CLASSES.length] ?? SIZE_CLASSES[0];
}

export function resolveShelfBookInitial(nickname: string): string {
  const first = Array.from(nickname.trim())[0];
  return first ? first.toUpperCase() : "?";
}

export function formatShelfBookCount(count: number): string {
  return count > 0
    ? `${count} ${LIFE_BOOK_SHELF_CONTENT.memoryCountSuffix}`
    : LIFE_BOOK_SHELF_CONTENT.spineEmptyLabel;
}

export function shelfBookAriaPressed(pulled: boolean): "true" | "false" {
  return pulled ? "true" : "false";
}
