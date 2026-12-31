import { z } from "zod";
import { MEMBER_LIFE_STATUSES } from "@/domain/constants/members";
import { RELATIONSHIP_SUBTYPES } from "@/domain/constants/relationships";
import type { MemberProfileFormValues } from "./member-profile-form";
import {
  defaultRelationshipFormValues,
  type InitialRelationshipRow,
  type RelationshipFormValues,
} from "./member-relationship-form";

export const MEMBER_PROFILE_DRAFT_VERSION = 1;
export const MEMBER_PROFILE_DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MEMBER_PROFILE_DRAFT_MAX_RAW_LENGTH = 200_000;
const DRAFT_SAVED_AT_FUTURE_SKEW_MS = 5 * 60 * 1000;
const RELATIONSHIP_DIRECTIONS = [
  "focus_is_child",
  "focus_is_child_of_couple",
  "focus_is_parent",
  "partner",
] as const;
const DRAFT_STRING = z.string().max(5000);
const DRAFT_SHORT_STRING = z.string().max(500);
const draftSchema = z.object({
  version: z.literal(MEMBER_PROFILE_DRAFT_VERSION),
  savedAt: z.string(),
  values: z.object({
    nickname: DRAFT_STRING,
    alias: DRAFT_STRING,
    birthMode: z.enum(["known", "unknown"]),
    birthYear: DRAFT_STRING,
    birthMonth: DRAFT_STRING,
    birthDay: DRAFT_STRING,
    deathYear: DRAFT_STRING,
    lifeStatus: z.enum(MEMBER_LIFE_STATUSES),
    lifeBookColor: DRAFT_STRING,
    occupation: DRAFT_STRING,
    hobbies: DRAFT_STRING,
    catchphrase: DRAFT_STRING,
    likes: DRAFT_STRING,
    dislikes: DRAFT_STRING,
    bio: DRAFT_STRING,
  }),
  mediaIds: z
    .object({
      portrait: z.string().max(100).nullable(),
      cardImage: z.string().max(100).nullable(),
    })
    .nullable(),
  relationshipRows: z
    .array(
      z.object({
        rowId: z
          .string()
          .min(1)
          .max(40)
          .regex(/^[a-zA-Z0-9_-]+$/),
        values: z.object({
          direction: z.enum(RELATIONSHIP_DIRECTIONS),
          relativeMemberId: DRAFT_SHORT_STRING,
          relativeCoupleId: DRAFT_SHORT_STRING,
          subtype: z.enum(RELATIONSHIP_SUBTYPES),
          roleLabel: DRAFT_SHORT_STRING,
          startedYear: DRAFT_SHORT_STRING,
          endedYear: DRAFT_SHORT_STRING,
        }),
      }),
    )
    .max(50),
});

export type MemberProfileDraft = z.infer<typeof draftSchema>;
export type MemberProfileDraftMediaIds = {
  portrait: string | null;
  cardImage: string | null;
};
export type MemberProfileDraftRelationshipRow = MemberProfileDraft["relationshipRows"][number];
export type MemberProfileDraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function sessionStorageOrNull(): MemberProfileDraftStorage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Per-user, per-family, per-form sessionStorage key (tab-scoped draft). */
export function buildMemberProfileDraftStorageKey(params: {
  familyId: string;
  mode: "create" | "edit";
  memberId?: string;
  userId: string;
}): string {
  return `or:member-profile-draft:v${MEMBER_PROFILE_DRAFT_VERSION}:${params.familyId}:${params.mode}:${params.memberId ?? "new"}:${params.userId}`;
}

export function parseMemberProfileDraft(
  raw: string | null,
  now: number = Date.now(),
): MemberProfileDraft | null {
  if (!raw || raw.length > MEMBER_PROFILE_DRAFT_MAX_RAW_LENGTH) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = draftSchema.safeParse(value);
  if (!parsed.success) return null;
  const savedAtMs = Date.parse(parsed.data.savedAt);
  if (!Number.isFinite(savedAtMs)) return null;
  const age = now - savedAtMs;
  if (age < -DRAFT_SAVED_AT_FUTURE_SKEW_MS || age > MEMBER_PROFILE_DRAFT_MAX_AGE_MS) return null;
  return parsed.data;
}

export function readMemberProfileDraft(
  storageKey: string,
  options: { storage?: MemberProfileDraftStorage | null; now?: number } = {},
): MemberProfileDraft | null {
  const storage = options.storage ?? sessionStorageOrNull();
  if (!storage) return null;
  try {
    const raw = storage.getItem(storageKey);
    const draft = parseMemberProfileDraft(raw, options.now);
    if (raw && !draft) storage.removeItem(storageKey);
    return draft;
  } catch {
    return null;
  }
}

export function writeMemberProfileDraft(
  storageKey: string,
  params: {
    values: MemberProfileFormValues;
    mediaIds: MemberProfileDraftMediaIds | null;
    relationshipRows: readonly MemberProfileDraftRelationshipRow[];
    now?: number;
  },
  options: { storage?: MemberProfileDraftStorage | null } = {},
): boolean {
  const storage = options.storage ?? sessionStorageOrNull();
  if (!storage) return false;
  const candidate: MemberProfileDraft = {
    version: MEMBER_PROFILE_DRAFT_VERSION,
    savedAt: new Date(params.now ?? Date.now()).toISOString(),
    values: params.values,
    mediaIds: params.mediaIds,
    relationshipRows: [...params.relationshipRows],
  };
  const parsed = draftSchema.safeParse(candidate);
  if (!parsed.success) return false;
  try {
    storage.setItem(storageKey, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

export function clearMemberProfileDraft(
  storageKey: string,
  options: { storage?: MemberProfileDraftStorage | null } = {},
): void {
  const storage = options.storage ?? sessionStorageOrNull();
  if (!storage) return;
  try {
    storage.removeItem(storageKey);
  } catch {
    // Draft storage is best-effort; private-mode quota errors never block the form.
  }
}

export function formatMemberProfileDraftSavedAt(iso: string): string {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return "";
  try {
    return new Intl.DateTimeFormat("th-TH", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export function relationshipRowHasNonDefaultValues(values: RelationshipFormValues): boolean {
  const defaults = defaultRelationshipFormValues();
  return (
    values.direction !== defaults.direction ||
    values.relativeMemberId !== defaults.relativeMemberId ||
    values.relativeCoupleId !== defaults.relativeCoupleId ||
    values.subtype !== defaults.subtype ||
    values.roleLabel !== defaults.roleLabel ||
    values.startedYear !== defaults.startedYear ||
    values.endedYear !== defaults.endedYear
  );
}

export function hasRelationshipRowsContent(
  rows: readonly { values: RelationshipFormValues }[],
): boolean {
  return rows.some((row) => relationshipRowHasNonDefaultValues(row.values));
}

export function relationshipRowsToDraft(
  rows: readonly InitialRelationshipRow[],
): MemberProfileDraftRelationshipRow[] {
  return rows.map((row) => ({ rowId: row.rowId, values: { ...row.values } }));
}

export function restoreRelationshipRows(
  rows: readonly MemberProfileDraftRelationshipRow[],
): InitialRelationshipRow[] {
  return rows.map((row) => ({ rowId: row.rowId, values: { ...row.values } }));
}

export function nextInitialRowNumberAfter(rows: readonly { rowId: string }[]): number {
  const max = rows.reduce((current, row) => {
    const parsed = Number.parseInt(row.rowId, 10);
    return Number.isFinite(parsed) ? Math.max(current, parsed) : current;
  }, 0);
  return Math.max(2, max + 1);
}
