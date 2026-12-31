import { describe, expect, it } from "vitest";
import {
  EMPTY_MEMBER_PROFILE_FORM_VALUES,
  type MemberProfileFormValues,
} from "./member-profile-form";
import {
  defaultRelationshipFormValues,
  type InitialRelationshipRow,
} from "./member-relationship-form";
import {
  MEMBER_PROFILE_DRAFT_MAX_AGE_MS,
  MEMBER_PROFILE_DRAFT_VERSION,
  buildMemberProfileDraftStorageKey,
  clearMemberProfileDraft,
  formatMemberProfileDraftSavedAt,
  hasRelationshipRowsContent,
  nextInitialRowNumberAfter,
  parseMemberProfileDraft,
  readMemberProfileDraft,
  relationshipRowsToDraft,
  restoreRelationshipRows,
  writeMemberProfileDraft,
  type MemberProfileDraftStorage,
} from "./member-profile-draft";

function createMemoryStorage(): MemberProfileDraftStorage & { readonly size: number } {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
    get size() {
      return store.size;
    },
  };
}

const VALUES: MemberProfileFormValues = {
  ...EMPTY_MEMBER_PROFILE_FORM_VALUES,
  nickname: "ทดสอบ ฉบับร่าง",
  alias: "พ่อทดสอบ",
  birthMode: "known",
  birthYear: "2505",
  birthMonth: "3",
  birthDay: "12",
  lifeStatus: "living",
  lifeBookColor: "#a1b2c3",
  bio: "ประวัติย่อสำหรับฉบับร่าง",
};

const ROWS: InitialRelationshipRow[] = [
  {
    rowId: "1",
    values: {
      ...defaultRelationshipFormValues(),
      relativeMemberId: "11111111-1111-4111-8111-111111111111",
    },
  },
];

describe("member profile draft helpers", () => {
  it("builds a versioned key scoped by user, family, mode, and member", () => {
    expect(
      buildMemberProfileDraftStorageKey({
        familyId: "family-1",
        mode: "create",
        userId: "user-1",
      }),
    ).toBe(`or:member-profile-draft:v${MEMBER_PROFILE_DRAFT_VERSION}:family-1:create:new:user-1`);
    expect(
      buildMemberProfileDraftStorageKey({
        familyId: "family-1",
        mode: "edit",
        memberId: "member-1",
        userId: "user-1",
      }),
    ).toBe(
      `or:member-profile-draft:v${MEMBER_PROFILE_DRAFT_VERSION}:family-1:edit:member-1:user-1`,
    );
  });

  it("roundtrips values, create media ids, and relationship rows through session storage", () => {
    const storage = createMemoryStorage();
    const key = "draft-key";
    const now = Date.parse("2027-01-01T10:00:00.000Z");
    const written = writeMemberProfileDraft(
      key,
      {
        values: VALUES,
        mediaIds: {
          portrait: "22222222-2222-4222-8222-222222222222",
          cardImage: null,
        },
        relationshipRows: relationshipRowsToDraft(ROWS),
        now,
      },
      { storage },
    );
    expect(written).toBe(true);
    const draft = readMemberProfileDraft(key, { storage, now: now + 30_000 });
    expect(draft).toMatchObject({
      version: MEMBER_PROFILE_DRAFT_VERSION,
      savedAt: "2027-01-01T10:00:00.000Z",
      values: VALUES,
      mediaIds: {
        portrait: "22222222-2222-4222-8222-222222222222",
        cardImage: null,
      },
    });
    expect(draft?.relationshipRows).toHaveLength(1);
    expect(restoreRelationshipRows(draft?.relationshipRows ?? [])).toEqual(ROWS);
  });

  it("rejects corrupt, oversized, stale, future-dated, or invalid drafts", () => {
    const now = Date.parse("2027-01-01T10:00:00.000Z");
    expect(parseMemberProfileDraft(null, now)).toBeNull();
    expect(parseMemberProfileDraft("{not-json", now)).toBeNull();
    expect(parseMemberProfileDraft("x".repeat(200_001), now)).toBeNull();
    const valid = {
      version: MEMBER_PROFILE_DRAFT_VERSION,
      savedAt: "2027-01-01T09:00:00.000Z",
      values: VALUES,
      mediaIds: null,
      relationshipRows: [],
    };
    expect(parseMemberProfileDraft(JSON.stringify({ ...valid, version: 2 }), now)).toBeNull();
    expect(parseMemberProfileDraft(JSON.stringify({ ...valid, savedAt: "bad" }), now)).toBeNull();
    expect(
      parseMemberProfileDraft(
        JSON.stringify({
          ...valid,
          savedAt: new Date(now - MEMBER_PROFILE_DRAFT_MAX_AGE_MS - 1000).toISOString(),
        }),
        now,
      ),
    ).toBeNull();
    expect(
      parseMemberProfileDraft(
        JSON.stringify({ ...valid, savedAt: new Date(now + 10 * 60 * 1000).toISOString() }),
        now,
      ),
    ).toBeNull();
    expect(
      parseMemberProfileDraft(
        JSON.stringify({ ...valid, values: { ...VALUES, lifeStatus: "unknown-status" } }),
        now,
      ),
    ).toBeNull();
    expect(
      parseMemberProfileDraft(
        JSON.stringify({
          ...valid,
          relationshipRows: [{ rowId: "1", values: { ...ROWS[0]?.values, subtype: "bad" } }],
        }),
        now,
      ),
    ).toBeNull();
  });

  it("removes an invalid stored draft when reading and clears explicitly", () => {
    const storage = createMemoryStorage();
    storage.setItem("key", "{corrupt");
    expect(readMemberProfileDraft("key", { storage })).toBeNull();
    expect(storage.size).toBe(0);
    storage.setItem("key", "anything");
    clearMemberProfileDraft("key", { storage });
    expect(storage.size).toBe(0);
  });

  it("fails closed without throwing when storage is missing or throws", () => {
    const throwing: MemberProfileDraftStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    const now = Date.parse("2027-01-01T10:00:00.000Z");
    expect(readMemberProfileDraft("key", { storage: null })).toBeNull();
    expect(
      writeMemberProfileDraft(
        "key",
        { values: VALUES, mediaIds: null, relationshipRows: [], now },
        { storage: null },
      ),
    ).toBe(false);
    expect(readMemberProfileDraft("key", { storage: throwing })).toBeNull();
    expect(
      writeMemberProfileDraft(
        "key",
        { values: VALUES, mediaIds: null, relationshipRows: [], now },
        { storage: throwing },
      ),
    ).toBe(false);
    expect(() => clearMemberProfileDraft("key", { storage: throwing })).not.toThrow();
  });

  it("formats saved timestamps and detects relationship row content", () => {
    expect(formatMemberProfileDraftSavedAt("2027-01-01T10:00:00.000Z")).not.toBe("");
    expect(formatMemberProfileDraftSavedAt("not-a-date")).toBe("");
    expect(hasRelationshipRowsContent([{ values: defaultRelationshipFormValues() }])).toBe(false);
    expect(hasRelationshipRowsContent(ROWS)).toBe(true);
    const partnerRow: InitialRelationshipRow = {
      rowId: "2",
      values: { ...defaultRelationshipFormValues(), direction: "partner" },
    };
    expect(hasRelationshipRowsContent([partnerRow])).toBe(true);
    expect(nextInitialRowNumberAfter([{ rowId: "1" }, { rowId: "7" }])).toBe(8);
    expect(nextInitialRowNumberAfter([])).toBe(2);
  });
});
