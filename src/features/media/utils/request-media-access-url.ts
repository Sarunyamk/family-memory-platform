import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { postJsonEnvelope } from "@/lib/api/post-json-envelope";
import type { MediaAccessUrlData, MediaAccessVariant } from "../types";

/** Requests a fresh short-lived signed URL for one media variant. */
export function requestMediaAccessUrl(params: {
  familyId: string;
  mediaId: string;
  variant: MediaAccessVariant;
}): Promise<ApiEnvelope<MediaAccessUrlData>> {
  return postJsonEnvelope<MediaAccessUrlData>(
    `/api/families/${encodeURIComponent(params.familyId)}/media/${encodeURIComponent(params.mediaId)}/access`,
    { variant: params.variant },
  );
}
