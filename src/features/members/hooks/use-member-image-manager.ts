"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
import type { AtteeMascotState } from "@/components/mascot/mascot-state";

export type MemberImageUploadPhase = "idle" | "uploading" | "saving" | "success" | "error";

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

/** Client state machine for profile portrait/cardImage upload, set, and clear. */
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
  const [consentAttestation, setConsentAttestation] = useState(false);
  const [aiGenerated, setAiGenerated] = useState(false);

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
    setPhase("error");
    setErrorMessage(message);
    setMessage(null);
    setPendingKind(null);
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
    setPendingKind(kind);
    setConfirmDeleteKind(null);
    setPickerKind(null);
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

    const saved = await requestSetMemberImage({
      familyId,
      memberId,
      kind,
      mediaId: completed.data.mediaId,
      expectedProfileRevision: revisionRef.current,
      idempotencyKey: crypto.randomUUID(),
    });
    if (!saved.ok) {
      fail(
        kind,
        `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(saved.error)}`,
        true,
      );
      return;
    }

    revisionRef.current = saved.data.profileRevision;
    setMediaIds((current) => ({ ...current, [kind]: saved.data.mediaId }));
    setPendingKind(null);
    setPhase("success");
    setMessage(MEMBER_IMAGE_CONTENT.uploadedNotice);
    router.refresh();
  }

  async function removeForKind(kind: MemberImageKind): Promise<void> {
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
    setPendingKind(kind);
    setErrorMessage(null);
    setMessage(null);
    setConfirmDeleteKind(null);
    setPhase("saving");
    const saved = await requestSetMemberImage({
      familyId,
      memberId,
      kind,
      mediaId,
      expectedProfileRevision: revisionRef.current,
      idempotencyKey: crypto.randomUUID(),
    });
    if (!saved.ok) {
      setPhase("error");
      setErrorMessage(
        `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(saved.error)}`,
      );
      setPendingKind(null);
      return false;
    }
    revisionRef.current = saved.data.profileRevision;
    replacePreview(kind, null);
    setMediaIds((current) => ({ ...current, [kind]: saved.data.mediaId }));
    setPendingKind(null);
    setPickerKind(null);
    setPhase("success");
    setMessage(MEMBER_IMAGE_CONTENT.librarySelectedNotice);
    router.refresh();
    return true;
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
    router.refresh();
  }

  const busy = phase === "uploading" || phase === "saving";

  return {
    mediaIds,
    previewByKind,
    phase,
    busy,
    message,
    errorMessage,
    pendingKind,
    confirmDeleteKind,
    pickerKind,
    consentAttestation,
    setConsentAttestation,
    aiGenerated,
    setAiGenerated,
    selectFiles,
    openPicker,
    closePicker,
    useLibraryImage,
    requestRemove,
    cancelRemove,
    confirmRemove: removeForKind,
    refreshLatest,
    mascotState: mascotStateForPhase(phase),
  };
}
