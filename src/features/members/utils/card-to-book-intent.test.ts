import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildCardToBookStartStyle,
  consumeTreeCardToBookIntent,
  CARD_TO_BOOK_INTENT_TTL_MS,
  storeTreeCardToBookIntent,
} from "./card-to-book-intent";

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key);
    },
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("card-to-book transition", () => {
  it("builds the inverse FLIP transform from source card rect to target rect", () => {
    const style = buildCardToBookStartStyle({
      sourceRect: { left: 122, top: 198, width: 156, height: 204 },
      targetRect: { left: 300, top: 300, width: 400, height: 200 },
    });
    expect(style).toEqual({
      transform: "translate(-300px, -100px) scale(0.39, 1.02)",
      opacity: 0.78,
    });
  });

  it("returns null for invalid or already-aligned rects", () => {
    expect(
      buildCardToBookStartStyle({
        sourceRect: { left: 0, top: 0, width: 0, height: 10 },
        targetRect: { left: 0, top: 0, width: 100, height: 100 },
      }),
    ).toBeNull();
    expect(
      buildCardToBookStartStyle({
        sourceRect: { left: 10, top: 20, width: 100, height: 100 },
        targetRect: { left: 10, top: 20, width: 100, height: 100 },
      }),
    ).toBeNull();
  });

  it("stores and consumes a one-shot intent per family/member", () => {
    const sessionStorage = createMemoryStorage();
    vi.stubGlobal("window", { sessionStorage });
    storeTreeCardToBookIntent({
      familyId: "family-1",
      memberId: "member-1",
      sourceRect: { left: 10.123, top: 20.456, width: 156, height: 204 },
      capturedAt: 1000,
    });
    expect(
      consumeTreeCardToBookIntent({ familyId: "family-1", memberId: "member-1", now: 1500 }),
    ).toEqual({
      sourceRect: { left: 10.12, top: 20.46, width: 156, height: 204 },
      capturedAt: 1000,
    });
    expect(
      consumeTreeCardToBookIntent({ familyId: "family-1", memberId: "member-1", now: 1500 }),
    ).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });

  it("rejects expired and malformed intents", () => {
    const sessionStorage = createMemoryStorage();
    vi.stubGlobal("window", { sessionStorage });
    storeTreeCardToBookIntent({
      familyId: "family-1",
      memberId: "member-1",
      sourceRect: { left: 10, top: 20, width: 156, height: 204 },
      capturedAt: 1000,
    });
    expect(
      consumeTreeCardToBookIntent({
        familyId: "family-1",
        memberId: "member-1",
        now: 1000 + CARD_TO_BOOK_INTENT_TTL_MS + 1,
      }),
    ).toBeNull();
    sessionStorage.setItem("our-roots:card-to-book:family-1:member-1", "{bad json");
    expect(
      consumeTreeCardToBookIntent({ familyId: "family-1", memberId: "member-1", now: 2000 }),
    ).toBeNull();
  });
});
