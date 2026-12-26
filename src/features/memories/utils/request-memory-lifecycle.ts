import type { MemoryDetailView } from "@/domain/schemas/memory";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestPublishMemory(params: {
  familyId: string;
  memoryId: string;
  expectedDraftRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MemoryDetailView>> {
  return sendJsonEnvelope<MemoryDetailView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}/publish`,
    method: "POST",
    body: { expectedDraftRevision: params.expectedDraftRevision },
    idempotencyKey: params.idempotencyKey,
  });
}

export type MemoryStatusAction = "unpublish" | "archive" | "unarchive";

export function requestMemoryStatusAction(params: {
  familyId: string;
  memoryId: string;
  action: MemoryStatusAction;
  expectedStatusRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MemoryDetailView>> {
  return sendJsonEnvelope<MemoryDetailView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}/${params.action}`,
    method: "POST",
    body: { expectedStatusRevision: params.expectedStatusRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
