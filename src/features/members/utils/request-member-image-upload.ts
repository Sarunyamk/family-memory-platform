import { MEMBER_IMAGE_PURPOSE_BY_KIND } from "@/domain/constants/members";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { MediaUploadAuthorizationData } from "@/features/media/types";
import type { MemberImageKind } from "../types";

/** Starts a context-bound member profile upload and returns its presigned PUT URL. */
export async function requestMemberImageUpload(params: {
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  file: File;
  consentAttestation: boolean;
  aiGenerated: boolean;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MediaUploadAuthorizationData>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/media-uploads`,
      {
        method: "POST",
        headers: withCsrfHeader({
          "content-type": "application/json",
          accept: "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          purpose: MEMBER_IMAGE_PURPOSE_BY_KIND[params.kind],
          declaredByteSize: params.file.size,
          ...(params.file.type ? { declaredMimeType: params.file.type } : {}),
          consentAttestation: params.consentAttestation,
          aiGenerated: params.aiGenerated,
        }),
      },
    );
    return await readApiEnvelope<MediaUploadAuthorizationData>(response);
  } catch {
    return {
      ok: false,
      error: createFallbackApiErrorPayload(),
      requestId: "client-fallback",
    };
  }
}
