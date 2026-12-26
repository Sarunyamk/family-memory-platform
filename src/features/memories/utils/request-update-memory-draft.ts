import type { UpdateMemoryDraftInput } from "@/domain/schemas/memory";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestUpdateMemoryDraft(params: {
  familyId: string;
  memoryId: string;
  input: UpdateMemoryDraftInput;
}): ReturnType<typeof sendJsonEnvelope<{ memoryId: string; draftRevision: number }>> {
  return sendJsonEnvelope<{ memoryId: string; draftRevision: number }>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}/draft`,
    method: "PATCH",
    body: params.input,
  });
}
