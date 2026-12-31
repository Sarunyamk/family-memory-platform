"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UseFormGetValues, UseFormReset, UseFormWatch } from "react-hook-form";
import type { MemberProfileFormValues } from "../utils/member-profile-form";
import type { InitialRelationshipRow } from "../utils/member-relationship-form";
import {
  clearMemberProfileDraft,
  hasRelationshipRowsContent,
  readMemberProfileDraft,
  relationshipRowsToDraft,
  restoreRelationshipRows,
  writeMemberProfileDraft,
  type MemberProfileDraftMediaIds,
} from "../utils/member-profile-draft";

const DRAFT_SAVE_DEBOUNCE_MS = 450;

export type UseMemberProfileDraftParams = {
  storageKey: string;
  mode: "create" | "edit";
  form: {
    watch: UseFormWatch<MemberProfileFormValues>;
    getValues: UseFormGetValues<MemberProfileFormValues>;
    reset: UseFormReset<MemberProfileFormValues>;
  };
  isDirty: boolean;
  enabled: boolean;
  mediaIds: MemberProfileDraftMediaIds | null;
  relationshipRows: readonly InitialRelationshipRow[];
  onRestoreMediaIds: (mediaIds: MemberProfileDraftMediaIds) => void;
  onRestoreRelationshipRows: (rows: InitialRelationshipRow[]) => void;
};

export type MemberProfileDraftController = {
  restoredAt: string | null;
  hasDraft: boolean;
  clearStoredDraft: () => void;
};

function hasPersistedMediaIds(mediaIds: MemberProfileDraftMediaIds | null): boolean {
  if (!mediaIds) return false;
  return Boolean(mediaIds.portrait || mediaIds.cardImage);
}

/**
 * Session-tab-only member profile draft: restores a valid recent draft on mount
 * and debounces autosave while the form has unsaved content. New File objects
 * and consent/AI attestations are intentionally never persisted.
 */
export function useMemberProfileDraft(
  params: UseMemberProfileDraftParams,
): MemberProfileDraftController {
  const [restoredAt, setRestoredAt] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const restoredAtRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const latestRef = useRef(params);
  const { storageKey, form, enabled } = params;
  const { watch, reset } = form;

  useEffect(() => {
    latestRef.current = params;
  });

  useEffect(() => {
    const draft = readMemberProfileDraft(storageKey);
    if (!draft) return;
    // Defer one tick so sessionStorage restore happens after mount without a
    // synchronous effect-driven state cascade.
    const timer = window.setTimeout(() => {
      const current = latestRef.current;
      reset(draft.values);
      if (current.mode === "create" && draft.mediaIds) {
        current.onRestoreMediaIds(draft.mediaIds);
      }
      if (current.mode === "create" && draft.relationshipRows.length > 0) {
        current.onRestoreRelationshipRows(restoreRelationshipRows(draft.relationshipRows));
      }
      restoredAtRef.current = draft.savedAt;
      setRestoredAt(draft.savedAt);
      setHasDraft(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [reset, storageKey]);

  const flushDraft = useCallback((key: string) => {
    const current = latestRef.current;
    if (!current.enabled) return;
    const shouldPersist =
      current.isDirty ||
      restoredAtRef.current !== null ||
      (current.mode === "create" &&
        (hasPersistedMediaIds(current.mediaIds) ||
          hasRelationshipRowsContent(current.relationshipRows)));
    if (!shouldPersist) {
      clearMemberProfileDraft(key);
      setHasDraft(false);
      return;
    }
    const written = writeMemberProfileDraft(key, {
      values: current.form.getValues(),
      mediaIds: current.mode === "create" ? current.mediaIds : null,
      relationshipRows:
        current.mode === "create" && hasRelationshipRowsContent(current.relationshipRows)
          ? relationshipRowsToDraft(current.relationshipRows)
          : [],
    });
    setHasDraft(written);
  }, []);

  const scheduleDraft = useCallback(
    (key: string) => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        flushDraft(key);
      }, DRAFT_SAVE_DEBOUNCE_MS);
    },
    [flushDraft],
  );

  useEffect(() => {
    if (!enabled) return;
    const subscription = watch(() => {
      scheduleDraft(storageKey);
    });
    return () => {
      subscription.unsubscribe();
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [enabled, scheduleDraft, storageKey, watch]);

  const mediaIdsKey = params.mediaIds
    ? `${params.mediaIds.portrait ?? ""}|${params.mediaIds.cardImage ?? ""}`
    : "";
  const relationshipRowsKey =
    params.mode === "create"
      ? params.relationshipRows.map((row) => `${row.rowId}:${JSON.stringify(row.values)}`).join("|")
      : "";

  useEffect(() => {
    if (!enabled) return;
    scheduleDraft(storageKey);
  }, [enabled, mediaIdsKey, relationshipRowsKey, scheduleDraft, storageKey]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    },
    [],
  );

  const clearStoredDraft = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    clearMemberProfileDraft(storageKey);
    restoredAtRef.current = null;
    setRestoredAt(null);
    setHasDraft(false);
  }, [storageKey]);

  return { restoredAt, hasDraft, clearStoredDraft };
}
