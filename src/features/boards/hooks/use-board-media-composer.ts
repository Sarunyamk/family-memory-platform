"use client";

import { useState } from "react";
import type { MediaUploadDuplicateCandidate } from "@/features/media/types";
import { requestMediaLibraryDetail } from "@/features/media/utils/request-media-library-detail";
import { requestMediaUploadDuplicateChoice } from "@/features/media/utils/request-media-upload-duplicate-choice";
import { cancelMediaUpload } from "@/features/members/utils/cancel-media-upload";
import { putMediaUploadFile } from "@/features/members/utils/put-media-upload-file";
import { requestCompleteMediaUpload } from "@/features/members/utils/request-complete-media-upload";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView, BoardMediaUploadPhase, BoardObjectView } from "../types";
import { buildDefaultBoardImageTransform } from "../utils/build-default-board-image-transform";
import { requestBoardMediaUpload } from "../utils/request-board-media-upload";
import { requestCreateBoardObject } from "../utils/request-create-board-object";
import { validateBoardImageFile } from "../utils/validate-board-image-file";

export type BoardMediaPendingDuplicate = {
  uploadId: string;
  candidates: MediaUploadDuplicateCandidate[];
};

const PHASE_LABELS: Record<BoardMediaUploadPhase, string | null> = {
  idle: null,
  uploading: BOARDS_CONTENT.mediaUploading,
  processing: BOARDS_CONTENT.mediaProcessing,
  saving: BOARDS_CONTENT.mediaSaving,
  duplicate: BOARDS_CONTENT.mediaDuplicatePending,
  error: null,
};

export function useBoardMediaComposer(params: {
  familyId: string;
  board: BoardDetailView;
  onObjectAdded: (object: BoardObjectView, notice: string) => void;
}) {
  const { familyId, board, onObjectAdded } = params;
  const [panelOpen, setPanelOpen] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [consentAttestation, setConsentAttestation] = useState(false);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [inputResetToken, setInputResetToken] = useState(0);
  const [phase, setPhase] = useState<BoardMediaUploadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDuplicate, setPendingDuplicate] = useState<BoardMediaPendingDuplicate | null>(null);
  const [duplicateBusy, setDuplicateBusy] = useState(false);

  const busy =
    phase === "uploading" || phase === "processing" || phase === "saving" || duplicateBusy;
  const toggleDisabled = busy || pendingDuplicate !== null;
  const phaseLabel = PHASE_LABELS[phase];

  function togglePanel(): void {
    if (toggleDisabled) return;
    setPanelOpen((current) => {
      const next = !current;
      if (!next) setShowPicker(false);
      return next;
    });
    setErrorMessage(null);
    if (phase === "error") setPhase("idle");
  }

  function togglePicker(): void {
    if (busy) return;
    setShowPicker((current) => !current);
  }

  function closePicker(): void {
    setShowPicker(false);
  }

  function handleConsentChange(value: boolean): void {
    setConsentAttestation(value);
    setErrorMessage(null);
    if (phase === "error") setPhase("idle");
  }

  function handleAiGeneratedChange(value: boolean): void {
    setAiGenerated(value);
  }

  function handleFileChange(files: FileList | null): void {
    const file = files?.[0] ?? null;
    setSelectedFile(file);
    setErrorMessage(null);
    if (phase === "error") setPhase("idle");
  }

  async function addImageObject(
    mediaId: string,
    width: number | null,
    height: number | null,
  ): Promise<boolean> {
    const transform = buildDefaultBoardImageTransform({
      sheetWidth: board.sheet.width,
      sheetHeight: board.sheet.height,
      mediaWidth: width,
      mediaHeight: height,
    });
    const envelope = await requestCreateBoardObject({
      familyId,
      boardId: board.boardId,
      input: {
        type: "image",
        transform,
        payload: { mediaId },
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) {
      setPhase("error");
      setErrorMessage(`${BOARDS_CONTENT.mediaErrorPrefix}${formatApiErrorNotice(envelope.error)}`);
      return false;
    }
    setPhase("idle");
    setErrorMessage(null);
    setSelectedFile(null);
    setInputResetToken((value) => value + 1);
    setConsentAttestation(false);
    setShowPicker(false);
    onObjectAdded(envelope.data, BOARDS_CONTENT.mediaSuccess);
    return true;
  }

  async function selectExisting(mediaId: string): Promise<boolean> {
    if (busy || pendingDuplicate) return false;
    setErrorMessage(null);
    setPhase("saving");
    const detailEnvelope = await requestMediaLibraryDetail({ familyId, mediaId });
    if (!detailEnvelope.ok) {
      setPhase("error");
      setErrorMessage(
        `${BOARDS_CONTENT.mediaErrorPrefix}${formatApiErrorNotice(detailEnvelope.error)}`,
      );
      return false;
    }
    return addImageObject(mediaId, detailEnvelope.data.width, detailEnvelope.data.height);
  }

  async function submitUpload(): Promise<void> {
    if (busy || pendingDuplicate) return;
    const file = selectedFile;
    if (!file) {
      setPhase("error");
      setErrorMessage(BOARDS_CONTENT.mediaEmptyFile);
      return;
    }
    const check = validateBoardImageFile(file);
    if (!check.ok) {
      setPhase("error");
      setErrorMessage(check.message);
      return;
    }
    if (!consentAttestation) {
      setPhase("error");
      setErrorMessage(BOARDS_CONTENT.mediaConsentRequired);
      return;
    }
    setPhase("uploading");
    setErrorMessage(null);
    const initiated = await requestBoardMediaUpload({
      familyId,
      boardId: board.boardId,
      file,
      consentAttestation: true,
      aiGenerated,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!initiated.ok) {
      setPhase("error");
      setErrorMessage(`${BOARDS_CONTENT.mediaErrorPrefix}${formatApiErrorNotice(initiated.error)}`);
      return;
    }
    const uploadId = initiated.data.uploadId;
    const uploaded = await putMediaUploadFile({
      url: initiated.data.uploadAuthorization.url,
      method: initiated.data.uploadAuthorization.method,
      headers: initiated.data.uploadAuthorization.headers,
      file,
    });
    if (!uploaded) {
      await cancelMediaUpload({ familyId, uploadId });
      setPhase("error");
      setErrorMessage(`${BOARDS_CONTENT.mediaErrorPrefix}${BOARDS_CONTENT.mediaUploadFailed}`);
      return;
    }
    setPhase("processing");
    const completed = await requestCompleteMediaUpload({
      familyId,
      uploadId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!completed.ok) {
      setPhase("error");
      setErrorMessage(`${BOARDS_CONTENT.mediaErrorPrefix}${formatApiErrorNotice(completed.error)}`);
      return;
    }
    if (completed.data.status === "duplicate_choice_required") {
      setPendingDuplicate({
        uploadId,
        candidates: completed.data.duplicateCandidates,
      });
      setPhase("duplicate");
      return;
    }
    setPhase("saving");
    await addImageObject(completed.data.mediaId, completed.data.width, completed.data.height);
  }

  async function chooseDuplicateExisting(existingMediaId: string): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    setErrorMessage(null);
    const resolved = await requestMediaUploadDuplicateChoice({
      familyId,
      uploadId: pending.uploadId,
      input: { choice: "use_existing", existingMediaId },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setDuplicateBusy(false);
    if (!resolved.ok) {
      setPhase("error");
      setErrorMessage(`${BOARDS_CONTENT.mediaErrorPrefix}${formatApiErrorNotice(resolved.error)}`);
      return;
    }
    setPendingDuplicate(null);
    setPhase("saving");
    await addImageObject(resolved.data.mediaId, resolved.data.width, resolved.data.height);
  }

  async function chooseDuplicateUploadNew(): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    setErrorMessage(null);
    const resolved = await requestMediaUploadDuplicateChoice({
      familyId,
      uploadId: pending.uploadId,
      input: { choice: "upload_new" },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setDuplicateBusy(false);
    if (!resolved.ok) {
      setPhase("error");
      setErrorMessage(`${BOARDS_CONTENT.mediaErrorPrefix}${formatApiErrorNotice(resolved.error)}`);
      return;
    }
    setPendingDuplicate(null);
    setPhase("saving");
    await addImageObject(resolved.data.mediaId, resolved.data.width, resolved.data.height);
  }

  async function cancelDuplicate(): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    await cancelMediaUpload({ familyId, uploadId: pending.uploadId });
    setDuplicateBusy(false);
    setPendingDuplicate(null);
    setPhase("idle");
    setErrorMessage(null);
    setSelectedFile(null);
    setInputResetToken((value) => value + 1);
  }

  return {
    panelOpen,
    showPicker,
    consentAttestation,
    aiGenerated,
    selectedFile,
    inputResetToken,
    phase,
    phaseLabel,
    errorMessage,
    pendingDuplicate,
    duplicateBusy,
    busy,
    toggleDisabled,
    togglePanel,
    togglePicker,
    closePicker,
    handleConsentChange,
    handleAiGeneratedChange,
    handleFileChange,
    selectExisting,
    submitUpload: () => {
      void submitUpload();
    },
    chooseDuplicateExisting: (existingMediaId: string) => {
      void chooseDuplicateExisting(existingMediaId);
    },
    chooseDuplicateUploadNew: () => {
      void chooseDuplicateUploadNew();
    },
    cancelDuplicate: () => {
      void cancelDuplicate();
    },
  };
}
