"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MemoryView } from "@/domain/schemas/memory";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import {
  requestAddMemoryScene,
  requestDeleteMemoryScene,
  requestReorderMemoryScenes,
  requestUpdateMemoryScene,
} from "../utils/request-memory-scenes";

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
  const [showPicker, setShowPicker] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [textDrafts, setTextDrafts] = useState<Record<string, string>>({});

  function apply(view: MemoryView): void {
    setScenes(view.scenes);
    setDraftRevision(view.draftRevision);
    router.refresh();
  }

  async function run(
    id: string,
    action: () => ReturnType<typeof requestAddMemoryScene>,
  ): Promise<boolean> {
    if (pendingId) return false;
    setPendingId(id);
    setErrorMessage(null);
    setNoticeMessage(null);
    const envelope = await action();
    setPendingId(null);
    if (!envelope.ok) {
      setErrorMessage(MEMORIES_CONTENT.sceneErrorPrefix + formatApiErrorNotice(envelope.error));
      return false;
    }
    apply(envelope.data);
    setNoticeMessage(MEMORIES_CONTENT.sceneSavedNotice);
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

  return {
    scenes,
    pendingId,
    showPicker,
    errorMessage,
    noticeMessage,
    textDrafts,
    setTextDraft,
    openPicker: () => setShowPicker(true),
    closePicker: () => setShowPicker(false),
    addScene,
    moveScene,
    saveSceneText,
    deleteScene,
  };
}
