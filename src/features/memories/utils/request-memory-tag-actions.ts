import type { MemoryDetailView, MemoryTagConsentView } from "@/domain/schemas/memory";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestSelfUntagMemory(params: {
  familyId: string;
  memoryId: string;
  memberId: string;
  expectedDraftRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MemoryDetailView>> {
  return sendJsonEnvelope<MemoryDetailView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}/self-untag`,
    method: "POST",
    body: {
      memberId: params.memberId,
      expectedDraftRevision: params.expectedDraftRevision,
    },
    idempotencyKey: params.idempotencyKey,
  });
}

export function requestGrantMemoryTagConsent(params: {
  familyId: string;
  memoryId: string;
  memberId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MemoryTagConsentView>> {
  return sendJsonEnvelope<MemoryTagConsentView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}/tag-consents`,
    method: "POST",
    body: { memberId: params.memberId },
    idempotencyKey: params.idempotencyKey,
  });
}
