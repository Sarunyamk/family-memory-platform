"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MemoryView } from "@/domain/schemas/memory";
import type { MediaUploadDuplicateCandidate } from "@/features/media/types";
import { requestMediaUploadDuplicateChoice } from "@/features/media/utils/request-media-upload-duplicate-choice";
import { withCsrfHeader } from "@/lib/api/csrf";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { putMediaUploadFile } from "@/features/members/utils/put-media-upload-file";
import { requestCompleteMediaUpload } from "@/features/members/utils/request-complete-media-upload";
import { requestMemoryDraftMediaUpload } from "../utils/request-memory-draft-media-upload";
import { findAddedScene } from "../utils/find-added-scene";
import {
  requestAddMemoryScene,
  requestDeleteMemoryScene,
  requestReorderMemoryScenes,
  requestUpdateMemoryScene,
} from "../utils/request-memory-scenes";

const SCENE_ARRIVAL_STORAGE_PREFIX = "our-roots:memory-scene-arrival:";

type StoredSceneArrival = {
  sceneId: string;
  draftRevision: number;
};

type PendingSceneDuplicate = {
  uploadId: string;
  candidates: MediaUploadDuplicateCandidate[];
};

function readArrivedSceneId(memoryId: string, draftRevision: number): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SCENE_ARRIVAL_STORAGE_PREFIX + memoryId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSceneArrival>;
    if (typeof parsed.sceneId === "string" && parsed.draftRevision === draftRevision) {
      return parsed.sceneId;
    }
  } catch {
    return null;
  }
  return null;
}

function rememberSceneArrival(
  memoryId: string,
  sceneId: string | null,
  draftRevision: number,
): void {
  if (typeof window === "undefined") return;
  try {
    const key = SCENE_ARRIVAL_STORAGE_PREFIX + memoryId;
    if (sceneId) {
      window.sessionStorage.setItem(
        key,
        JSON.stringify({ sceneId, draftRevision } satisfies StoredSceneArrival),
      );
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage can be unavailable in private/locked contexts; motion is optional.
  }
}

export type SceneManagerMemory = Pick<MemoryView, "scenes" | "draftRevision">;

export function useMemorySceneManager(params: {
  familyId: string;
  memoryId: string;
  initialScenes: MemoryView["scenes"];
  initialDraftRevision: number;
}) {
  const { familyId, memoryId, initialScenes, initialDraftRevision } = params;
  const router = useRouter();
  const [scenes, setScenes] = useState<MemoryView["scenes"]>([...initialScenes]);
  const [draftRevision, setDraftRevision] = useState(initialDraftRevision);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);
  const [pendingDuplicate, setPendingDuplicate] = useState<PendingSceneDuplicate | null>(null);
  const [duplicateBusy, setDuplicateBusy] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [propsRevisionSeen, setPropsRevisionSeen] = useState(initialDraftRevision);
  const uploadRunRef = useRef(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [noticeVerified, setNoticeVerified] = useState(false);
  const [textDrafts, setTextDrafts] = useState<Record<string, string>>({});
  const [arrivedSceneId, setArrivedSceneId] = useState<string | null>(() =>
    readArrivedSceneId(memoryId, initialDraftRevision),
  );

  // Adopt a newer server snapshot without remounting (a remount would drop an
  // in-flight upload/duplicate prompt if router.refresh lands mid-request).
  if (initialDraftRevision !== propsRevisionSeen) {
    setPropsRevisionSeen(initialDraftRevision);
    if (!pendingId && !pendingDuplicate && initialDraftRevision > draftRevision) {
      setScenes([...initialScenes]);
      setDraftRevision(initialDraftRevision);
      setTextDrafts({});
      setErrorMessage(null);
      setNoticeMessage(null);
      setNoticeVerified(false);
    }
  }

  useEffect(() => {
    rememberSceneArrival(memoryId, null, initialDraftRevision);
  }, [memoryId, initialDraftRevision]);

  function apply(view: MemoryView, arrivedId: string | null): void {
    setScenes(view.scenes);
    setDraftRevision(view.draftRevision);
    rememberSceneArrival(memoryId, arrivedId, view.draftRevision);
    router.refresh();
  }

  async function run(
    id: string,
    action: () => ReturnType<typeof requestAddMemoryScene>,
    allowWhilePending = false,
  ): Promise<boolean> {
    if (pendingId && !allowWhilePending) return false;
    const previousScenes = scenes;
    setPendingId(id);
    setErrorMessage(null);
    setNoticeMessage(null);
    setNoticeVerified(false);
    const envelope = await action();
    setPendingId(null);
    if (!envelope.ok) {
      setErrorMessage(MEMORIES_CONTENT.sceneErrorPrefix + formatApiErrorNotice(envelope.error));
      return false;
    }
    const addedScene = findAddedScene(previousScenes, envelope.data.scenes);
    apply(envelope.data, addedScene?.sceneId ?? null);
    setNoticeMessage(MEMORIES_CONTENT.sceneSavedNotice);
    setNoticeVerified(true);
    return true;
  }

  async function addScene(mediaId: string): Promise<boolean> {
    const ok = await run("add", () =>
      requestAddMemoryScene({ familyId, memoryId, mediaId, expectedDraftRevision: draftRevision }),
    );
    if (ok) setShowPicker(false);
    return ok;
  }

  async function moveScene(index: number, direction: -1 | 1): Promise<void> {
    const target = index + direction;
    if (target < 0 || target >= scenes.length) return;
    const next = [...scenes];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(target, 0, item);
    await run(item.sceneId, () =>
      requestReorderMemoryScenes({
        familyId,
        memoryId,
        orderedSceneIds: next.map((scene) => scene.sceneId),
        expectedDraftRevision: draftRevision,
      }),
    );
  }

  async function saveSceneText(sceneId: string, currentText: string | null): Promise<void> {
    const value = textDrafts[sceneId] ?? currentText ?? "";
    await run(sceneId, () =>
      requestUpdateMemoryScene({
        familyId,
        memoryId,
        sceneId,
        text: value.trim() ? value : null,
        expectedDraftRevision: draftRevision,
      }),
    );
  }

  async function discardUpload(uploadId: string): Promise<void> {
    await fetch(
      `/api/families/${encodeURIComponent(familyId)}/media-uploads/${encodeURIComponent(uploadId)}`,
      {
        method: "DELETE",
        headers: withCsrfHeader({ accept: "application/json" }),
        credentials: "same-origin",
        cache: "no-store",
      },
    ).catch(() => undefined);
  }

  async function cancelUpload(): Promise<void> {
    const uploadId = activeUploadId ?? pendingDuplicate?.uploadId ?? null;
    if (!uploadId || duplicateBusy) return;
    uploadRunRef.current += 1;
    setActiveUploadId(null);
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    setPendingId(null);
    setNoticeMessage(MEMORIES_CONTENT.sceneUploadCancelled);
    setNoticeVerified(false);
    await discardUpload(uploadId);
  }

  async function addSceneFromResolvedUpload(mediaId: string): Promise<boolean> {
    setPendingDuplicate(null);
    setActiveUploadId(null);
    return run(
      "add",
      () =>
        requestAddMemoryScene({
          familyId,
          memoryId,
          mediaId,
          expectedDraftRevision: draftRevision,
        }),
      true,
    );
  }

  async function chooseDuplicateExisting(existingMediaId: string): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    setErrorMessage(null);
    setNoticeMessage(null);
    setNoticeVerified(false);
    const resolved = await requestMediaUploadDuplicateChoice({
      familyId,
      uploadId: pending.uploadId,
      input: { choice: "use_existing", existingMediaId },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!resolved.ok) {
      setDuplicateBusy(false);
      setErrorMessage(MEMORIES_CONTENT.sceneErrorPrefix + formatApiErrorNotice(resolved.error));
      return;
    }
    setDuplicateBusy(false);
    await addSceneFromResolvedUpload(resolved.data.mediaId);
  }

  async function chooseDuplicateUploadNew(): Promise<void> {
    const pending = pendingDuplicate;
    if (!pending || duplicateBusy) return;
    setDuplicateBusy(true);
    setErrorMessage(null);
    setNoticeMessage(null);
    setNoticeVerified(false);
    const resolved = await requestMediaUploadDuplicateChoice({
      familyId,
      uploadId: pending.uploadId,
      input: { choice: "upload_new" },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!resolved.ok) {
      setDuplicateBusy(false);
      setErrorMessage(MEMORIES_CONTENT.sceneErrorPrefix + formatApiErrorNotice(resolved.error));
      return;
    }
    setDuplicateBusy(false);
    await addSceneFromResolvedUpload(resolved.data.mediaId);
  }

  async function uploadAndAdd(file: File, consent: boolean): Promise<boolean> {
    if (!consent) {
      setErrorMessage(MEMORIES_CONTENT.sceneUploadConsentRequired);
      return false;
    }
    if (pendingId) return false;
    const run = uploadRunRef.current + 1;
    uploadRunRef.current = run;
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    setPendingId("upload");
    setErrorMessage(null);
    setNoticeMessage(null);
    setNoticeVerified(false);
    const initiate = await requestMemoryDraftMediaUpload({
      familyId,
      memoryId,
      file,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!initiate.ok) {
      setPendingId(null);
      setErrorMessage(MEMORIES_CONTENT.sceneErrorPrefix + formatApiErrorNotice(initiate.error));
      return false;
    }
    const uploadId = initiate.data.uploadId;
    setActiveUploadId(uploadId);
    const uploaded = await putMediaUploadFile({
      url: initiate.data.uploadAuthorization.url,
      method: initiate.data.uploadAuthorization.method,
      headers: initiate.data.uploadAuthorization.headers,
      file,
    });
    if (uploadRunRef.current !== run) return false;
    if (!uploaded) {
      await discardUpload(uploadId);
      setActiveUploadId(null);
      setPendingId(null);
      setErrorMessage(MEMORIES_CONTENT.sceneErrorPrefix + MEMORIES_CONTENT.sceneUploadFailed);
      return false;
    }
    const completed = await requestCompleteMediaUpload({
      familyId,
      uploadId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (uploadRunRef.current !== run) return false;
    if (!completed.ok) {
      setActiveUploadId(null);
      setPendingId(null);
      setErrorMessage(MEMORIES_CONTENT.sceneErrorPrefix + formatApiErrorNotice(completed.error));
      return false;
    }
    if (completed.data.status === "duplicate_choice_required") {
      setActiveUploadId(uploadId);
      setPendingDuplicate({
        uploadId,
        candidates: completed.data.duplicateCandidates,
      });
      return false;
    }
    setActiveUploadId(null);
    setPendingId(null);
    return addScene(completed.data.mediaId);
  }

  async function deleteScene(sceneId: string): Promise<void> {
    await run(sceneId, () =>
      requestDeleteMemoryScene({
        familyId,
        memoryId,
        sceneId,
        expectedDraftRevision: draftRevision,
      }),
    );
  }

  function setTextDraft(sceneId: string, value: string): void {
    setTextDrafts((current) => ({ ...current, [sceneId]: value }));
  }

  function refreshLatest(): void {
    if (pendingId) return;
    uploadRunRef.current += 1;
    rememberSceneArrival(memoryId, null, draftRevision);
    setPendingId(null);
    setActiveUploadId(null);
    setPendingDuplicate(null);
    setDuplicateBusy(false);
    setArrivedSceneId(null);
    setShowPicker(false);
    setErrorMessage(null);
    setNoticeMessage(null);
    setNoticeVerified(false);
    setTextDrafts({});
    router.refresh();
  }

  return {
    scenes,
    arrivedSceneId,
    pendingId,
    pendingDuplicate,
    duplicateBusy,
    showPicker,
    errorMessage,
    noticeMessage,
    noticeVerified,
    textDrafts,
    setTextDraft,
    openPicker: () => setShowPicker(true),
    closePicker: () => setShowPicker(false),
    addScene,
    uploadAndAdd,
    chooseDuplicateExisting,
    chooseDuplicateUploadNew,
    cancelUpload,
    moveScene,
    saveSceneText,
    deleteScene,
    refreshLatest,
  };
}
