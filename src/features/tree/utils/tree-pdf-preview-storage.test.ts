import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearStoredTreePdfExportId,
  readStoredTreePdfExportId,
  storeTreePdfExportId,
} from "./tree-pdf-preview-storage";

const FAMILY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const EXPORT_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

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

describe("tree PDF preview storage", () => {
  it("stores, reads, and clears a valid export id per family", () => {
    const sessionStorage = createMemoryStorage();
    vi.stubGlobal("window", { sessionStorage });
    storeTreePdfExportId({ familyId: FAMILY_ID, exportId: EXPORT_ID });
    expect(readStoredTreePdfExportId(FAMILY_ID)).toBe(EXPORT_ID);
    expect(readStoredTreePdfExportId("another-family")).toBeNull();
    clearStoredTreePdfExportId(FAMILY_ID);
    expect(readStoredTreePdfExportId(FAMILY_ID)).toBeNull();
  });

  it("ignores malformed values and unavailable storage", () => {
    const sessionStorage = createMemoryStorage();
    vi.stubGlobal("window", { sessionStorage });
    storeTreePdfExportId({ familyId: FAMILY_ID, exportId: "not-a-uuid" });
    expect(sessionStorage.length).toBe(0);
    sessionStorage.setItem(`our-roots:tree-pdf-preview:${FAMILY_ID}`, "{bad");
    expect(readStoredTreePdfExportId(FAMILY_ID)).toBeNull();
    const failingStorage: Storage = {
      ...createMemoryStorage(),
      getItem: () => {
        throw new Error("storage blocked");
      },
      setItem: () => {
        throw new Error("storage blocked");
      },
      removeItem: () => {
        throw new Error("storage blocked");
      },
    };
    vi.stubGlobal("window", { sessionStorage: failingStorage });
    expect(() => storeTreePdfExportId({ familyId: FAMILY_ID, exportId: EXPORT_ID })).not.toThrow();
    expect(readStoredTreePdfExportId(FAMILY_ID)).toBeNull();
    expect(() => clearStoredTreePdfExportId(FAMILY_ID)).not.toThrow();
  });
});
