import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemoryLikeToggleData } from "../types";

/** Likes or unlikes a published memory for the current user (K0 natural idempotent). */
export function requestSetMemoryLike(params: {
  familyId: string;
  memoryId: string;
  liked: boolean;
}): ReturnType<typeof sendJsonEnvelope<MemoryLikeToggleData>> {
  return sendJsonEnvelope<MemoryLikeToggleData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}/like`,
    method: params.liked ? "DELETE" : "PUT",
  });
}
