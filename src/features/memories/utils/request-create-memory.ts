import type { CreateMemoryInput } from "@/domain/schemas/memory";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestCreateMemory(params: {
  familyId: string;
  input: CreateMemoryInput;
}): ReturnType<typeof sendJsonEnvelope<{ memoryId: string; draftRevision: number }>> {
  return sendJsonEnvelope<{ memoryId: string; draftRevision: number }>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memories`,
    method: "POST",
    body: params.input,
  });
}
