"use client";

import { useEffect, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEDIA_LIBRARY_CONTENT } from "../constants/media-library-content";
import type { MediaLibraryDetailView } from "../types";
import { readConflictLatestMedia } from "../utils/read-conflict-latest-media";
import {
  addTagMemberId,
  formValuesToMetadataPayload,
  isMetadataFormDirty,
  metadataToFormValues,
  removeTagMemberId,
  type MediaMetadataFormValues,
} from "../utils/media-metadata-form";
import { requestHideMedia } from "../utils/request-hide-media";
import { requestMediaLibraryDetail } from "../utils/request-media-library-detail";
import { requestUnhideMedia } from "../utils/request-unhide-media";
import { requestUpdateMediaMetadata } from "../utils/request-update-media-metadata";

const EMPTY_FORM: MediaMetadataFormValues = { name: "", photoDate: "", tagMemberIds: [] };

export type MediaVisibilityAction = "hide" | "unhide";

export function useMediaLibraryDetail(params: {
  familyId: string;
  mediaId: string;
  onMutated: () => void;
}) {
  const { familyId, mediaId, onMutated } = params;
  const [detail, setDetail] = useState<MediaLibraryDetailView | null>(null);
  const [loadPhase, setLoadPhase] = useState<"loading" | "idle" | "error">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [form, setForm] = useState<MediaMetadataFormValues>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [conflictLatest, setConflictLatest] = useState<MediaLibraryDetailView | null>(null);
  const [confirmAction, setConfirmAction] = useState<MediaVisibilityAction | null>(null);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);
  const [visibilityMessage, setVisibilityMessage] = useState<string | null>(null);
  const [pendingTagMemberId, setPendingTagMemberId] = useState("");
  const requestSequence = useRef(0);

  useEffect(() => {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    let active = true;
    const timeout = setTimeout(() => {
      if (!active) return;
      setLoadPhase("loading");
      setLoadError(null);
      setFormMessage(null);
      setFormError(null);
      setConflictLatest(null);
      setConfirmAction(null);
      setVisibilityError(null);
      setVisibilityMessage(null);
      void requestMediaLibraryDetail({ familyId, mediaId }).then((envelope) => {
        if (!active || requestSequence.current !== sequence) return;
        if (!envelope.ok) {
          setLoadPhase("error");
          setLoadError(formatApiErrorNotice(envelope.error));
          return;
        }
        setDetail(envelope.data);
        setForm(metadataToFormValues(envelope.data.sourceMetadata));
        setLoadPhase("idle");
      });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [familyId, mediaId, reloadToken]);

  const dirty = detail ? isMetadataFormDirty(form, detail.sourceMetadata) : false;
  const canEditMetadata = Boolean(detail?.canEditMetadata);
  const canManageVisibility = Boolean(detail?.canManageVisibility);
  const canUnhide = Boolean(
    detail && detail.visibility === "hidden" && canManageVisibility && !detail.consentHold,
  );

  function setName(value: string): void {
    setForm((current) => ({ ...current, name: value }));
    setFormMessage(null);
  }

  function setPhotoDate(value: string): void {
    setForm((current) => ({ ...current, photoDate: value }));
    setFormMessage(null);
  }

  function addTag(memberId: string): void {
    setForm((current) => ({
      ...current,
      tagMemberIds: addTagMemberId(current.tagMemberIds, memberId),
    }));
    setFormMessage(null);
  }

  function removeTag(memberId: string): void {
    setForm((current) => ({
      ...current,
      tagMemberIds: removeTagMemberId(current.tagMemberIds, memberId),
    }));
    setFormMessage(null);
  }

  function addPendingTag(): void {
    if (!pendingTagMemberId) return;
    addTag(pendingTagMemberId);
    setPendingTagMemberId("");
  }

  function resetForm(): void {
    if (!detail) return;
    setForm(metadataToFormValues(detail.sourceMetadata));
    setFormError(null);
    setFormMessage(null);
    setConflictLatest(null);
  }

  function adoptLatest(): void {
    if (!detail) return;
    setForm(metadataToFormValues(detail.sourceMetadata));
    setFormError(null);
    setConflictLatest(null);
  }

  function reloadDetail(): void {
    setReloadToken((value) => value + 1);
  }

  async function saveMetadata(): Promise<void> {
    if (!detail || saving) return;
    if (!detail.canEditMetadata) {
      setFormError(MEDIA_LIBRARY_CONTENT.formReadOnly);
      return;
    }
    if (!isMetadataFormDirty(form, detail.sourceMetadata)) {
      setFormMessage(MEDIA_LIBRARY_CONTENT.formNoChanges);
      setFormError(null);
      return;
    }
    setSaving(true);
    setFormMessage(null);
    setFormError(null);
    setConflictLatest(null);
    const payload = formValuesToMetadataPayload(form);
    const envelope = await requestUpdateMediaMetadata({
      familyId,
      mediaId: detail.mediaId,
      input: { ...payload, expectedMediaRevision: detail.revision },
      idempotencyKey: crypto.randomUUID(),
    });
    setSaving(false);
    if (!envelope.ok) {
      if (envelope.error.code === "REVISION_CONFLICT") {
        const latest = readConflictLatestMedia(envelope.error.details);
        if (latest) {
          setDetail(latest);
          setConflictLatest(latest);
          setFormError(formatApiErrorNotice(envelope.error));
          return;
        }
      }
      setFormError(
        `${MEDIA_LIBRARY_CONTENT.formErrorPrefix}${formatApiErrorNotice(envelope.error)}`,
      );
      return;
    }
    setDetail(envelope.data);
    setForm(metadataToFormValues(envelope.data.sourceMetadata));
    setFormMessage(MEDIA_LIBRARY_CONTENT.formSaved);
    onMutated();
  }

  function requestVisibilityAction(action: MediaVisibilityAction): void {
    setConfirmAction(action);
    setVisibilityError(null);
    setVisibilityMessage(null);
  }

  function cancelVisibilityAction(): void {
    setConfirmAction(null);
  }

  async function confirmVisibilityAction(): Promise<void> {
    if (!detail || !confirmAction || visibilityBusy) return;
    const action = confirmAction;
    setVisibilityBusy(true);
    setVisibilityError(null);
    setVisibilityMessage(null);
    const base = {
      familyId,
      mediaId: detail.mediaId,
      expectedMediaRevision: detail.revision,
      idempotencyKey: crypto.randomUUID(),
    };
    const envelope =
      action === "hide" ? await requestHideMedia(base) : await requestUnhideMedia(base);
    setVisibilityBusy(false);
    setConfirmAction(null);
    if (!envelope.ok) {
      if (envelope.error.code === "REVISION_CONFLICT") {
        const latest = readConflictLatestMedia(envelope.error.details);
        if (latest) setDetail(latest);
      }
      setVisibilityError(
        `${MEDIA_LIBRARY_CONTENT.actionErrorPrefix}${formatApiErrorNotice(envelope.error)}`,
      );
      return;
    }
    setDetail(envelope.data);
    setVisibilityMessage(
      action === "hide" ? MEDIA_LIBRARY_CONTENT.hideSuccess : MEDIA_LIBRARY_CONTENT.unhideSuccess,
    );
    onMutated();
  }

  return {
    detail,
    loadPhase,
    loadError,
    reloadDetail,
    form,
    setName,
    setPhotoDate,
    addTag,
    removeTag,
    pendingTagMemberId,
    setPendingTagMemberId,
    addPendingTag,
    dirty,
    canEditMetadata,
    canManageVisibility,
    canUnhide,
    saving,
    formMessage,
    formError,
    conflictLatest,
    saveMetadata,
    resetForm,
    adoptLatest,
    confirmAction,
    requestVisibilityAction,
    cancelVisibilityAction,
    confirmVisibilityAction,
    visibilityBusy,
    visibilityError,
    visibilityMessage,
  };
}
