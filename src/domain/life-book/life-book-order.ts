export type LifeBookEventPrecision = "unknown" | "year" | "month" | "day";

export type LifeBookEventDate = {
  precision: LifeBookEventPrecision;
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
};

export type LifeBookMediaPlaceholderReason = "not_ready" | "hidden" | "consent_hold";

export type LifeBookCoverMedia = {
  mediaId: string | null;
  placeholder: boolean;
  reason: LifeBookMediaPlaceholderReason | null;
};

export type LifeBookLikeInfo = {
  count: number;
  likedByViewer: boolean;
};

export type LifeBookMemoryCandidate = {
  memoryId: string;
  title: string;
  eventDate: LifeBookEventDate;
  coverMedia: LifeBookCoverMedia | null;
  archived: boolean;
  likeInfo: LifeBookLikeInfo | null;
  createdAt: Date;
};

export type LifeBookMemoryCard = Omit<LifeBookMemoryCandidate, "createdAt">;

export type LifeBookCursorPosition = {
  known: boolean;
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
  createdAt: string;
  memoryId: string;
};

type SortKey = {
  known: boolean;
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
  createdAtMs: number;
  memoryId: string;
};

function isKnownEventDate(eventDate: LifeBookEventDate): boolean {
  return eventDate.precision !== "unknown" && typeof eventDate.eventYear === "number";
}

function sortKeyFromCandidate(candidate: LifeBookMemoryCandidate): SortKey {
  const known = isKnownEventDate(candidate.eventDate);
  return {
    known,
    eventYear: known ? candidate.eventDate.eventYear : null,
    eventMonth: known ? candidate.eventDate.eventMonth : null,
    eventDay: known ? candidate.eventDate.eventDay : null,
    createdAtMs: candidate.createdAt.getTime(),
    memoryId: candidate.memoryId,
  };
}

function compareNullableDesc(a: number | null, b: number | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

function compareSortKeys(a: SortKey, b: SortKey): number {
  if (a.known !== b.known) return a.known ? -1 : 1;
  if (a.known && b.known) {
    const yearDiff = (b.eventYear ?? 0) - (a.eventYear ?? 0);
    if (yearDiff !== 0) return yearDiff;
    const monthDiff = compareNullableDesc(a.eventMonth, b.eventMonth);
    if (monthDiff !== 0) return monthDiff;
    const dayDiff = compareNullableDesc(a.eventDay, b.eventDay);
    if (dayDiff !== 0) return dayDiff;
  }
  const createdDiff = b.createdAtMs - a.createdAtMs;
  if (createdDiff !== 0) return createdDiff;
  return a.memoryId < b.memoryId ? 1 : a.memoryId > b.memoryId ? -1 : 0;
}

export function compareLifeBookCandidates(
  a: LifeBookMemoryCandidate,
  b: LifeBookMemoryCandidate,
): number {
  return compareSortKeys(sortKeyFromCandidate(a), sortKeyFromCandidate(b));
}

export function toLifeBookCursorPosition(
  candidate: LifeBookMemoryCandidate,
): LifeBookCursorPosition {
  const key = sortKeyFromCandidate(candidate);
  return {
    known: key.known,
    eventYear: key.eventYear,
    eventMonth: key.eventMonth,
    eventDay: key.eventDay,
    createdAt: candidate.createdAt.toISOString(),
    memoryId: candidate.memoryId,
  };
}

function sortKeyFromCursor(cursor: LifeBookCursorPosition): SortKey {
  return {
    known: cursor.known,
    eventYear: cursor.eventYear,
    eventMonth: cursor.eventMonth,
    eventDay: cursor.eventDay,
    createdAtMs: new Date(cursor.createdAt).getTime(),
    memoryId: cursor.memoryId,
  };
}

/** True when the candidate sorts strictly after the cursor position. */
export function isLifeBookCandidateAfterCursor(
  candidate: LifeBookMemoryCandidate,
  cursor: LifeBookCursorPosition,
): boolean {
  return compareSortKeys(sortKeyFromCandidate(candidate), sortKeyFromCursor(cursor)) > 0;
}

export function toLifeBookMemoryCard(candidate: LifeBookMemoryCandidate): LifeBookMemoryCard {
  return {
    memoryId: candidate.memoryId,
    title: candidate.title,
    eventDate: candidate.eventDate,
    coverMedia: candidate.coverMedia,
    archived: candidate.archived,
    likeInfo: candidate.likeInfo,
  };
}
