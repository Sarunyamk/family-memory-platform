import { describe, expect, it } from "vitest";
import {
  compareLifeBookCandidates,
  isLifeBookCandidateAfterCursor,
  toLifeBookCursorPosition,
  type LifeBookMemoryCandidate,
} from "./life-book-order";

function candidate(
  memoryId: string,
  eventDate: LifeBookMemoryCandidate["eventDate"],
  createdAt: string,
): LifeBookMemoryCandidate {
  return {
    memoryId,
    title: `memory ${memoryId}`,
    eventDate,
    coverMedia: null,
    archived: false,
    likeInfo: null,
    createdAt: new Date(createdAt),
  };
}

describe("Life Book ordering", () => {
  it("orders known dates newest first, unknown last, with deterministic tie-breakers", () => {
    const items = [
      candidate(
        "unknown-new",
        { precision: "unknown", eventYear: null, eventMonth: null, eventDay: null },
        "2026-03-01T00:00:00Z",
      ),
      candidate(
        "year-2560",
        { precision: "year", eventYear: 2560, eventMonth: null, eventDay: null },
        "2026-01-01T00:00:00Z",
      ),
      candidate(
        "month-2560-05",
        { precision: "month", eventYear: 2560, eventMonth: 5, eventDay: null },
        "2026-01-02T00:00:00Z",
      ),
      candidate(
        "day-2560-05-20",
        { precision: "day", eventYear: 2560, eventMonth: 5, eventDay: 20 },
        "2026-01-03T00:00:00Z",
      ),
      candidate(
        "year-2562",
        { precision: "year", eventYear: 2562, eventMonth: null, eventDay: null },
        "2026-01-04T00:00:00Z",
      ),
    ].sort(compareLifeBookCandidates);
    expect(items.map((item) => item.memoryId)).toEqual([
      "year-2562",
      "day-2560-05-20",
      "month-2560-05",
      "year-2560",
      "unknown-new",
    ]);
  });

  it("keeps cursor filtering strictly after the last returned card", () => {
    const first = candidate(
      "m1",
      { precision: "year", eventYear: 2560, eventMonth: null, eventDay: null },
      "2026-01-01T00:00:00Z",
    );
    const second = candidate(
      "m2",
      { precision: "unknown", eventYear: null, eventMonth: null, eventDay: null },
      "2026-01-02T00:00:00Z",
    );
    const cursor = toLifeBookCursorPosition(first);
    expect(isLifeBookCandidateAfterCursor(second, cursor)).toBe(true);
    expect(isLifeBookCandidateAfterCursor(first, cursor)).toBe(false);
  });
});
