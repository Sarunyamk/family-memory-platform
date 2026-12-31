"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaUploadDuplicateCandidate } from "@/features/media/types";
import type { DuplicateChoiceRequestInput } from "@/features/media/utils/request-media-upload-duplicate-choice";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import type { MemberImageKind } from "../types";
import { attachNewMemberImage } from "../utils/attach-new-member-image";
import { cancelMediaUpload } from "../utils/cancel-media-upload";
import { resolveNewMemberImageDuplicate } from "../utils/resolve-new-member-image-duplicate";
import { uploadNewMemberImage } from "../utils/upload-new-member-image";
import { validateMemberImageFile } from "../utils/validate-member-image-file";

export type MemberCreateImagePhase = "idle" | "uploading" | "duplicate" | "error" | "done";

export type MemberCreateImageDuplicate = {
  kind: MemberImageKind;
  uploadId: string;
  candidates: MediaUploadDuplicateCandidate[];
};

type KindUploadStatus =
  | { stage: "pending" }
  | { stage: "ready"; readyMediaId: string }
  | { stage: "done" }
  | { stage: "skipped" };

type PreviewByKind = Record<MemberImageKind, string | null>;
type FilesByKind = Record<MemberImageKind, File | null>;

const CREATE_IMAGE_KINDS: readonly MemberImageKind[] = ["portrait", "cardImage"];

const EMPTY_PREVIEWS: PreviewByKind = { portrait: null, cardImage: null };
const EMPTY_FILES: FilesByKind = { portrait: null, cardImage: null };
const EMPTY_LIBRARY_MEDIA: Record<MemberImageKind, string | null> = {
  portrait: null,
  cardImage: null,
};
const EMPTY_ERRORS: Record<MemberImageKind, string | null> = {
  portrait: null,
  cardImage: null,
};

export type UseMemberCreateImageUploadsParams = {
  familyId: string;
  onSelectionChange?: () => void;
};

/**
 * Create-form image selection state plus the post-create upload pipeline.
 * New files can only be uploaded after the Member exists (existing member
 * upload endpoints); the pipeline runs right after creation, before initial
 * relationships, and pauses for duplicate choice or retry/skip errors.
 */
export function useMemberCreateImageUploads(params: UseMemberCreateImageUploadsParams) {
  const { familyId, onSelectionChange } = params;
  const [libraryMediaIds, setLibraryMediaIds] =
    useState<Record<MemberImageKind, string | null>>(EMPTY_LIBRARY_MEDIA);
  const [previewUrls, setPreviewUrls] = useState<PreviewByKind>(EMPTY_PREVIEWS);
  const [selectionErrors, setSelectionErrors] =
    useState<Record<MemberImageKind, string | null>>(EMPTY_ERRORS);
  const [consentAttestation, setConsentAttestationState] = useState(false);
  const [aiGenerated, setAiGeneratedState] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [uploadPhase, setUploadPhase] = useState<MemberCreateImagePhase>("idle");
  const [activeKind, setActiveKind] = useState<MemberImageKind | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDuplicate, setPendingDuplicate] = useState<MemberCreateImageDuplicate | null>(null);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [duplicateBusy, setDuplicateBusy] = useState(false);

  const filesRef = useRef<FilesByKind>(EMPTY_FILES);
  const previewUrlsRef = useRef<PreviewByKind>(EMPTY_PREVIEWS);
  const consentedRef = useRef(false);
  const aiGeneratedRef = useRef(false);
  const mountedRef = useRef(false);
  const memberIdRef = useRef<string | null>(null);
  const profileRevisionRef = useRef(1);
  const statusRef = useRef<Record<MemberImageKind, KindUploadStatus>>({
    portrait: { stage: "skipped" },
    cardImage: { stage: "skipped" },
  });
  const runningRef = useRef(false);
  const onCompletedRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const url of Object.values(previewUrlsRef.current)) {
        if (url) URL.revokeObjectURL(url);
      }
    };
  }, []);

  function replacePreview(kind: MemberImageKind, nextUrl: string | null): void {
    const previous = previewUrlsRef.current[kind];
    if (previous) URL.revokeObjectURL(previous);
    const next = { ...previewUrlsRef.current, [kind]: nextUrl };
    previewUrlsRef.current = next;
    setPreviewUrls(next);
  }

  function clearSelectionError(kind: MemberImageKind): void {
    setSelectionErrors((current) => ({ ...current, [kind]: null }));
  }

  function selectLibraryMedia(kind: MemberImageKind, mediaId: string): void {
    filesRef.current = { ...filesRef.current, [kind]: null };
    replacePreview(kind, null);
    setLibraryMediaIds((current) => ({ ...current, [kind]: mediaId }));
    clearSelectionError(kind);
    onSelectionChange?.();
  }

  function selectFile(kind: MemberImageKind, file: File | null): void {
    if (!file) return;
    const check = validateMemberImageFile(file);
    if (!check.ok) {
      setSelectionErrors((current) => ({ ...current, [kind]: check.message }));
      return;
    }
    filesRef.current = { ...filesRef.current, [kind]: file };
    replacePreview(kind, URL.createObjectURL(file));
    setLibraryMediaIds((current) => ({ ...current, [kind]: null }));
    clearSelectionError(kind);
    onSelectionChange?.();
  }

  function clearKind(kind: MemberImageKind): void {
    filesRef.current = { ...filesRef.current, [kind]: null };
    replacePreview(kind, null);
    setLibraryMediaIds((current) => ({ ...current, [kind]: null }));
    clearSelectionError(kind);
    onSelectionChange?.();
  }

  function resetSelections(mediaIds: Record<MemberImageKind, string | null>): void {
    for (const kind of CREATE_IMAGE_KINDS) {
      filesRef.current = { ...filesRef.current, [kind]: null };
      replacePreview(kind, null);
    }
    setLibraryMediaIds({
      portrait: mediaIds.portrait,
      cardImage: mediaIds.cardImage,
    });
    setSelectionErrors(EMPTY_ERRORS);
    setConsentError(null);
    onSelectionChange?.();
  }

  function restoreLibraryMediaIds(mediaIds: Record<MemberImageKind, string | null>): void {
    resetSelections(mediaIds);
  }

  function clearSelections(): void {
    resetSelections({ portrait: null, cardImage: null });
  }

  function setConsentAttestation(value: boolean): void {
    consentedRef.current = value;
    setConsentAttestationState(value);
    if (value) setConsentError(null);
  }

  function setAiGenerated(value: boolean): void {
    aiGeneratedRef.current = value;
    setAiGeneratedState(value);
  }

  function flagConsentRequired(): void {
    setConsentError(MEMBER_IMAGE_CONTENT.consentRequired);
    if (typeof document === "undefined") return;
    // Wait for the submit busy state to clear so the checkbox is enabled.
    window.setTimeout(() => {
      document.getElementById("member-create-image-consent")?.focus();
    }, 0);
  }

  function finishAll(): void {
    if (!mountedRef.current) return;
    setUploadPhase("done");
    setActiveKind(null);
    setPendingDuplicate(null);
    setDuplicateError(null);
    setErrorMessage(null);
    setDuplicateBusy(false);
    const callback = onCompletedRef.current;
    onCompletedRef.current = null;
    callback?.();
  }

  async function runQueue(): Promise<void> {
    if (runningRef.current) return;
    runningRef.current = true;
    try {
      for (const kind of CREATE_IMAGE_KINDS) {
        const status = statusRef.current[kind];
        if (status.stage === "done" || status.stage === "skipped") continue;
        setActiveKind(kind);
        setUploadPhase("uploading");
        setErrorMessage(null);
        const memberId = memberIdRef.current;
        if (!memberId) return;
        if (status.stage === "ready") {
          const attached = await attachNewMemberImage({
            familyId,
            memberId,
            kind,
            mediaId: status.readyMediaId,
            expectedProfileRevision: profileRevisionRef.current,
          });
          if (!mountedRef.current) return;
          if (attached.status === "failed") {
            setErrorMessage(attached.message);
            setUploadPhase("error");
            return;
          }
          profileRevisionRef.current = attached.profileRevision;
          statusRef.current[kind] = { stage: "done" };
          continue;
        }
        const file = filesRef.current[kind];
        if (!file) {
          statusRef.current[kind] = { stage: "skipped" };
          continue;
        }
        const result = await uploadNewMemberImage({
          familyId,
          memberId,
          kind,
          file,
          consentAttestation: consentedRef.current,
          aiGenerated: aiGeneratedRef.current,
          expectedProfileRevision: profileRevisionRef.current,
        });
        if (!mountedRef.current) return;
        if (result.status === "attached") {
          profileRevisionRef.current = result.profileRevision;
          statusRef.current[kind] = { stage: "done" };
          continue;
        }
        if (result.status === "duplicate") {
          setPendingDuplicate({
            kind,
            uploadId: result.uploadId,
            candidates: result.candidates,
          });
          setDuplicateError(null);
          setDuplicateBusy(false);
          setUploadPhase("duplicate");
          return;
        }
        statusRef.current[kind] = result.readyMediaId
          ? { stage: "ready", readyMediaId: result.readyMediaId }
          : { stage: "pending" };
        setErrorMessage(result.message);
        setUploadPhase("error");
        return;
      }
      finishAll();
    } finally {
      runningRef.current = false;
    }
  }

  function startAfterCreate(params: {
    memberId: string;
    initialProfileRevision: number;
    onCompleted: () => void;
  }): boolean {
    const hasPendingFiles = CREATE_IMAGE_KINDS.some((kind) => filesRef.current[kind] !== null);
    if (!hasPendingFiles || uploadPhase !== "idle") return false;
    memberIdRef.current = params.memberId;
    profileRevisionRef.current = params.initialProfileRevision;
    onCompletedRef.current = params.onCompleted;
    const nextStatus: Record<MemberImageKind, KindUploadStatus> = {
      portrait: filesRef.current.portrait ? { stage: "pending" } : { stage: "skipped" },
      cardImage: filesRef.current.cardImage ? { stage: "pending" } : { stage: "skipped" },
    };
    statusRef.current = nextStatus;
    setErrorMessage(null);
    setDuplicateError(null);
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    setUploadPhase("uploading");
    setActiveKind(CREATE_IMAGE_KINDS.find((kind) => nextStatus[kind].stage === "pending") ?? null);
    void runQueue();
    return true;
  }

  async function resolveDuplicate(input: DuplicateChoiceRequestInput): Promise<void> {
    const pending = pendingDuplicate;
    const memberId = memberIdRef.current;
    if (!pending || !memberId || duplicateBusy) return;
    setDuplicateBusy(true);
    setDuplicateError(null);
    const result = await resolveNewMemberImageDuplicate({
      familyId,
      memberId,
      kind: pending.kind,
      uploadId: pending.uploadId,
      input,
      expectedProfileRevision: profileRevisionRef.current,
    });
    if (!mountedRef.current) return;
    setDuplicateBusy(false);
    if (result.status === "unresolved") {
      setDuplicateError(result.message);
      return;
    }
    if (result.status === "failed") {
      statusRef.current[pending.kind] = {
        stage: "ready",
        readyMediaId: result.readyMediaId,
      };
      setPendingDuplicate(null);
      setErrorMessage(result.message);
      setUploadPhase("error");
      return;
    }
    profileRevisionRef.current = result.profileRevision;
    statusRef.current[pending.kind] = { stage: "done" };
    setPendingDuplicate(null);
    setUploadPhase("uploading");
    void runQueue();
  }

  function resolveDuplicateExisting(existingMediaId: string): Promise<void> {
    return resolveDuplicate({ choice: "use_existing", existingMediaId });
  }

  function resolveDuplicateUploadNew(): Promise<void> {
    return resolveDuplicate({ choice: "upload_new" });
  }

  async function cancelDuplicate(): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    setDuplicateError(null);
    await cancelMediaUpload({ familyId, uploadId: pending.uploadId });
    if (!mountedRef.current) return;
    statusRef.current[pending.kind] = { stage: "skipped" };
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    setUploadPhase("uploading");
    void runQueue();
  }

  function retryError(): void {
    if (uploadPhase !== "error") return;
    setErrorMessage(null);
    setUploadPhase("uploading");
    void runQueue();
  }

  function skipRemaining(): void {
    if (uploadPhase !== "error") return;
    for (const kind of CREATE_IMAGE_KINDS) {
      const status = statusRef.current[kind];
      if (status.stage === "pending" || status.stage === "ready") {
        statusRef.current[kind] = { stage: "skipped" };
      }
    }
    setErrorMessage(null);
    finishAll();
  }

  const blocksRelationships =
    uploadPhase === "uploading" || uploadPhase === "duplicate" || uploadPhase === "error";
  const requiresAttention = uploadPhase === "duplicate" || uploadPhase === "error";
  const busy = uploadPhase === "uploading" || duplicateBusy;
  const hasPendingUploads = Boolean(previewUrls.portrait || previewUrls.cardImage);
  const hasAnySelection = Boolean(
    hasPendingUploads || libraryMediaIds.portrait || libraryMediaIds.cardImage,
  );

  return {
    libraryMediaIds,
    previewUrls,
    selectionErrors,
    consentAttestation,
    aiGenerated,
    consentError,
    uploadPhase,
    activeKind,
    errorMessage,
    pendingDuplicate,
    duplicateError,
    duplicateBusy,
    blocksRelationships,
    requiresAttention,
    busy,
    hasPendingUploads,
    hasAnySelection,
    selectLibraryMedia,
    selectFile,
    clearKind,
    restoreLibraryMediaIds,
    clearSelections,
    setConsentAttestation,
    setAiGenerated,
    flagConsentRequired,
    startAfterCreate,
    resolveDuplicateExisting,
    resolveDuplicateUploadNew,
    cancelDuplicate,
    retryError,
    skipRemaining,
  };
}

export type MemberCreateImageUploads = ReturnType<typeof useMemberCreateImageUploads>;
