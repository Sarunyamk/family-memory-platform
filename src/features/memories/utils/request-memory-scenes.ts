import type { MemoryView } from "@/domain/schemas/memory";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

const base = (familyId: string, memoryId: string) =>
  `/api/families/${encodeURIComponent(familyId)}/memories/${encodeURIComponent(memoryId)}/draft/scenes`;

export function requestAddMemoryScene(params: {
  familyId: string;
  memoryId: string;
  mediaId: string;
  expectedDraftRevision: number;
}): ReturnType<typeof sendJsonEnvelope<MemoryView>> {
  return sendJsonEnvelope<MemoryView>({
    url: base(params.familyId, params.memoryId),
    method: "POST",
    body: { mediaId: params.mediaId, expectedDraftRevision: params.expectedDraftRevision },
  });
}

export function requestUpdateMemoryScene(params: {
  familyId: string;
  memoryId: string;
  sceneId: string;
  text: string | null;
  expectedDraftRevision: number;
}): ReturnType<typeof sendJsonEnvelope<MemoryView>> {
  return sendJsonEnvelope<MemoryView>({
    url: `${base(params.familyId, params.memoryId)}/${encodeURIComponent(params.sceneId)}`,
    method: "PATCH",
    body: { text: params.text, expectedDraftRevision: params.expectedDraftRevision },
  });
}

export function requestDeleteMemoryScene(params: {
  familyId: string;
  memoryId: string;
  sceneId: string;
  expectedDraftRevision: number;
}): ReturnType<typeof sendJsonEnvelope<MemoryView>> {
  return sendJsonEnvelope<MemoryView>({
    url: `${base(params.familyId, params.memoryId)}/${encodeURIComponent(params.sceneId)}`,
    method: "DELETE",
    body: { expectedDraftRevision: params.expectedDraftRevision },
  });
}

export function requestReorderMemoryScenes(params: {
  familyId: string;
  memoryId: string;
  orderedSceneIds: readonly string[];
  expectedDraftRevision: number;
}): ReturnType<typeof sendJsonEnvelope<MemoryView>> {
  return sendJsonEnvelope<MemoryView>({
    url: `${base(params.familyId, params.memoryId)}/order`,
    method: "PUT",
    body: {
      orderedSceneIds: [...params.orderedSceneIds],
      expectedDraftRevision: params.expectedDraftRevision,
    },
  });
}
