"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AtteeMascotState } from "@/components/mascot/mascot-state";
import type { MediaUploadDuplicateCandidate } from "@/features/media/types";
import { requestMediaUploadDuplicateChoice } from "@/features/media/utils/request-media-upload-duplicate-choice";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import type { MemberImageKind } from "../types";
import { cancelMediaUpload } from "../utils/cancel-media-upload";
import { putMediaUploadFile } from "../utils/put-media-upload-file";
import { requestClearMemberImage } from "../utils/request-clear-member-image";
import { requestCompleteMediaUpload } from "../utils/request-complete-media-upload";
import { requestMemberImageUpload } from "../utils/request-member-image-upload";
import { requestSetMemberImage } from "../utils/request-set-member-image";
import { validateMemberImageFile } from "../utils/validate-member-image-file";

export type MemberImageUploadPhase =
  "idle" | "uploading" | "saving" | "duplicate" | "success" | "error";

export type MemberImageDuplicatePending = {
  kind: MemberImageKind;
  uploadId: string;
  candidates: MediaUploadDuplicateCandidate[];
};

type PreviewByKind = Record<MemberImageKind, string | null>;
type MediaIdsByKind = Record<MemberImageKind, string | null>;

export type UseMemberImageManagerParams = {
  familyId: string;
  memberId: string;
  profileRevision: number;
  portraitMediaId: string | null;
  cardImageMediaId: string | null;
};

function mascotStateForPhase(phase: MemberImageUploadPhase): AtteeMascotState {
  if (phase === "uploading") return "uploading";
  if (phase === "saving") return "saving";
  if (phase === "success") return "success";
  if (phase === "error") return "error";
  return "idle";
}

/**
 * Client state machine for profile portrait/cardImage upload, duplicate
 * choice, library reuse, set, and clear. Every mutation re-checks rights and
 * profile revision on the server.
 */
export function useMemberImageManager(params: UseMemberImageManagerParams) {
  const { familyId, memberId, profileRevision, portraitMediaId, cardImageMediaId } = params;
  const router = useRouter();
  const revisionRef = useRef(profileRevision);
  const previewRef = useRef<PreviewByKind>({ portrait: null, cardImage: null });
  const [mediaIds, setMediaIds] = useState<MediaIdsByKind>({
    portrait: portraitMediaId,
    cardImage: cardImageMediaId,
  });
  const [previewByKind, setPreviewByKind] = useState<PreviewByKind>({
    portrait: null,
    cardImage: null,
  });
  const [phase, setPhase] = useState<MemberImageUploadPhase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingKind, setPendingKind] = useState<MemberImageKind | null>(null);
  const [confirmDeleteKind, setConfirmDeleteKind] = useState<MemberImageKind | null>(null);
  const [pickerKind, setPickerKind] = useState<MemberImageKind | null>(null);
  const [pendingDuplicate, setPendingDuplicate] = useState<MemberImageDuplicatePending | null>(
    null,
  );
  const [duplicateBusy, setDuplicateBusy] = useState(false);
  const [consentAttestation, setConsentAttestation] = useState(false);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [arrivedKind, setArrivedKind] = useState<MemberImageKind | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      revisionRef.current = profileRevision;
      setMediaIds((current) =>
        current.portrait === portraitMediaId && current.cardImage === cardImageMediaId
          ? current
          : { portrait: portraitMediaId, cardImage: cardImageMediaId },
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [profileRevision, portraitMediaId, cardImageMediaId]);

  useEffect(() => {
    const previews = previewRef.current;
    return () => {
      for (const url of Object.values(previews)) {
        if (url) URL.revokeObjectURL(url);
      }
    };
  }, []);

  function replacePreview(kind: MemberImageKind, nextUrl: string | null): void {
    const previous = previewRef.current[kind];
    if (previous) URL.revokeObjectURL(previous);
    const next = { ...previewRef.current, [kind]: nextUrl };
    previewRef.current = next;
    setPreviewByKind(next);
  }

  function fail(kind: MemberImageKind, message: string, clearPreview: boolean): void {
    if (clearPreview) replacePreview(kind, null);
    setArrivedKind(null);
    setPhase("error");
    setErrorMessage(message);
    setMessage(null);
    setPendingKind(null);
    setPendingDuplicate(null);
    setDuplicateBusy(false);
  }

  async function persistMemberImage(params: {
    kind: MemberImageKind;
    mediaId: string;
    notice: string;
    keepPreviewOnSuccess: boolean;
    closePicker?: boolean;
  }): Promise<boolean> {
    const { kind, mediaId, notice, keepPreviewOnSuccess, closePicker = false } = params;
    const saved = await requestSetMemberImage({
      familyId,
      memberId,
      kind,
      mediaId,
      expectedProfileRevision: revisionRef.current,
      idempotencyKey: crypto.randomUUID(),
    });
    if (!saved.ok) {
      replacePreview(kind, null);
      setPhase("error");
      setErrorMessage(
        `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(saved.error)}`,
      );
      setMessage(null);
      setPendingKind(null);
      setPendingDuplicate(null);
      setDuplicateBusy(false);
      return false;
    }
    revisionRef.current = saved.data.profileRevision;
    if (!keepPreviewOnSuccess) replacePreview(kind, null);
    setMediaIds((current) => ({ ...current, [kind]: saved.data.mediaId }));
    setPendingKind(null);
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    if (closePicker) setPickerKind(null);
    setPhase("success");
    setArrivedKind(kind);
    setMessage(notice);
    router.refresh();
    return true;
  }

  async function uploadForKind(kind: MemberImageKind, file: File): Promise<void> {
    const check = validateMemberImageFile(file);
    if (!check.ok) {
      fail(kind, check.message, false);
      return;
    }
    if (!consentAttestation) {
      fail(kind, MEMBER_IMAGE_CONTENT.consentRequired, false);
      return;
    }

    replacePreview(kind, URL.createObjectURL(file));
    setArrivedKind(null);
    setPendingKind(kind);
    setConfirmDeleteKind(null);
    setPickerKind(null);
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    setErrorMessage(null);
    setMessage(null);
    setPhase("uploading");

    const init = await requestMemberImageUpload({
      familyId,
      memberId,
      kind,
      file,
      consentAttestation: true,
      aiGenerated,
      idempotencyKey: crypto.randomUUID(),
    });
    if (!init.ok) {
      fail(
        kind,
        `${MEMBER_IMAGE_CONTENT.uploadingErrorPrefix}${formatApiErrorNotice(init.error)}`,
        true,
      );
      return;
    }
    const uploadId = init.data.uploadId;
    const uploaded = await putMediaUploadFile({
      url: init.data.uploadAuthorization.url,
      method: init.data.uploadAuthorization.method,
      headers: init.data.uploadAuthorization.headers,
      file,
    });
    if (!uploaded) {
      await cancelMediaUpload({ familyId, uploadId });
      fail(
        kind,
        `${MEMBER_IMAGE_CONTENT.uploadingErrorPrefix}${MEMBER_IMAGE_CONTENT.uploadFailedGeneric}`,
        true,
      );
      return;
    }

    setPhase("saving");
    const completed = await requestCompleteMediaUpload({
      familyId,
      uploadId,
      idempotencyKey: crypto.randomUUID(),
    });
    if (!completed.ok) {
      fail(
        kind,
        `${MEMBER_IMAGE_CONTENT.processingErrorPrefix}${formatApiErrorNotice(completed.error)}`,
        true,
      );
      return;
    }
    if (completed.data.status === "duplicate_choice_required") {
      setPendingDuplicate({
        kind,
        uploadId: completed.data.uploadId,
        candidates: completed.data.duplicateCandidates,
      });
      setPhase("duplicate");
      return;
    }

    await persistMemberImage({
      kind,
      mediaId: completed.data.mediaId,
      notice: MEMBER_IMAGE_CONTENT.uploadedNotice,
      keepPreviewOnSuccess: true,
    });
  }

  async function removeForKind(kind: MemberImageKind): Promise<void> {
    setArrivedKind(null);
    setPendingKind(kind);
    setPickerKind(null);
    setErrorMessage(null);
    setMessage(null);
    setPhase("saving");
    const cleared = await requestClearMemberImage({
      familyId,
      memberId,
      kind,
      expectedProfileRevision: revisionRef.current,
      idempotencyKey: crypto.randomUUID(),
    });
    if (!cleared.ok) {
      fail(
        kind,
        `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(cleared.error)}`,
        false,
      );
      return;
    }
    revisionRef.current = cleared.data.profileRevision;
    replacePreview(kind, null);
    setMediaIds((current) => ({ ...current, [kind]: null }));
    setConfirmDeleteKind(null);
    setPendingKind(null);
    setPhase("success");
    setMessage(MEMBER_IMAGE_CONTENT.removedNotice);
    router.refresh();
  }

  function selectFiles(kind: MemberImageKind, files: FileList | null): void {
    const file = files?.[0];
    if (!file) return;
    void uploadForKind(kind, file);
  }

  function openPicker(kind: MemberImageKind): void {
    setPickerKind((current) => (current === kind ? null : kind));
    setConfirmDeleteKind(null);
    setErrorMessage(null);
    setMessage(null);
  }

  function closePicker(): void {
    setPickerKind(null);
  }

  async function useLibraryImage(kind: MemberImageKind, mediaId: string): Promise<boolean> {
    setArrivedKind(null);
    setPendingKind(kind);
    setErrorMessage(null);
    setMessage(null);
    setConfirmDeleteKind(null);
    setPhase("saving");
    return persistMemberImage({
      kind,
      mediaId,
      notice: MEMBER_IMAGE_CONTENT.librarySelectedNotice,
      keepPreviewOnSuccess: false,
      closePicker: true,
    });
  }

  async function chooseDuplicateExisting(existingMediaId: string): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    setErrorMessage(null);
    setMessage(null);
    const resolved = await requestMediaUploadDuplicateChoice({
      familyId,
      uploadId: pending.uploadId,
      input: { choice: "use_existing", existingMediaId },
      idempotencyKey: crypto.randomUUID(),
    });
    if (!resolved.ok) {
      setDuplicateBusy(false);
      setPhase("duplicate");
      setErrorMessage(
        `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(resolved.error)}`,
      );
      return;
    }
    setPendingDuplicate(null);
    await persistMemberImage({
      kind: pending.kind,
      mediaId: resolved.data.mediaId,
      notice: MEMBER_IMAGE_CONTENT.duplicateUsedExistingNotice,
      keepPreviewOnSuccess: false,
    });
  }

  async function chooseDuplicateUploadNew(): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    setErrorMessage(null);
    setMessage(null);
    setPhase("saving");
    const resolved = await requestMediaUploadDuplicateChoice({
      familyId,
      uploadId: pending.uploadId,
      input: { choice: "upload_new" },
      idempotencyKey: crypto.randomUUID(),
    });
    if (!resolved.ok) {
      setDuplicateBusy(false);
      setPhase("duplicate");
      setErrorMessage(
        `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(resolved.error)}`,
      );
      return;
    }
    setPendingDuplicate(null);
    await persistMemberImage({
      kind: pending.kind,
      mediaId: resolved.data.mediaId,
      notice: MEMBER_IMAGE_CONTENT.uploadedNotice,
      keepPreviewOnSuccess: true,
    });
  }

  async function cancelDuplicate(): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    await cancelMediaUpload({ familyId, uploadId: pending.uploadId });
    replacePreview(pending.kind, null);
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    setPendingKind(null);
    setPhase("idle");
    setErrorMessage(null);
    setMessage(null);
  }

  function requestRemove(kind: MemberImageKind): void {
    setConfirmDeleteKind(kind);
    setErrorMessage(null);
    setMessage(null);
  }

  function cancelRemove(): void {
    setConfirmDeleteKind(null);
  }

  function refreshLatest(): void {
    setArrivedKind(null);
    router.refresh();
  }

  const busy = phase === "uploading" || phase === "saving" || phase === "duplicate";

  return {
    mediaIds,
    previewByKind,
    arrivedKind,
    phase,
    busy,
    message,
    errorMessage,
    pendingKind,
    confirmDeleteKind,
    pickerKind,
    pendingDuplicate,
    duplicateBusy,
    consentAttestation,
    setConsentAttestation,
    aiGenerated,
    setAiGenerated,
    selectFiles,
    openPicker,
    closePicker,
    useLibraryImage,
    chooseDuplicateExisting,
    chooseDuplicateUploadNew,
    cancelDuplicate,
    requestRemove,
    cancelRemove,
    confirmRemove: removeForKind,
    refreshLatest,
    mascotState: mascotStateForPhase(phase),
  };
}
