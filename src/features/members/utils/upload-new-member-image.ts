import type { MediaUploadDuplicateCandidate } from "@/features/media/types";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import type { MemberImageKind } from "../types";
import { attachNewMemberImage } from "./attach-new-member-image";
import { cancelMediaUpload } from "./cancel-media-upload";
import { putMediaUploadFile } from "./put-media-upload-file";
import { requestCompleteMediaUpload } from "./request-complete-media-upload";
import { requestMemberImageUpload } from "./request-member-image-upload";

export type UploadNewMemberImageResult =
  | { status: "attached"; mediaId: string; profileRevision: number }
  | { status: "duplicate"; uploadId: string; candidates: MediaUploadDuplicateCandidate[] }
  | { status: "failed"; message: string; readyMediaId: string | null };

/**
 * Uploads a new profile image for a just-created member using the existing
 * member-scoped upload endpoints, then attaches the ready Media row.
 */
export async function uploadNewMemberImage(params: {
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  file: File;
  consentAttestation: boolean;
  aiGenerated: boolean;
  expectedProfileRevision: number;
}): Promise<UploadNewMemberImageResult> {
  if (!params.consentAttestation) {
    return {
      status: "failed",
      message: MEMBER_IMAGE_CONTENT.consentRequired,
      readyMediaId: null,
    };
  }
  const init = await requestMemberImageUpload({
    familyId: params.familyId,
    memberId: params.memberId,
    kind: params.kind,
    file: params.file,
    consentAttestation: true,
    aiGenerated: params.aiGenerated,
    idempotencyKey: crypto.randomUUID(),
  });
  if (!init.ok) {
    return {
      status: "failed",
      message: `${MEMBER_IMAGE_CONTENT.uploadingErrorPrefix}${formatApiErrorNotice(init.error)}`,
      readyMediaId: null,
    };
  }
  const uploadId = init.data.uploadId;
  const uploaded = await putMediaUploadFile({
    url: init.data.uploadAuthorization.url,
    method: init.data.uploadAuthorization.method,
    headers: init.data.uploadAuthorization.headers,
    file: params.file,
  });
  if (!uploaded) {
    await cancelMediaUpload({ familyId: params.familyId, uploadId });
    return {
      status: "failed",
      message: `${MEMBER_IMAGE_CONTENT.uploadingErrorPrefix}${MEMBER_IMAGE_CONTENT.uploadFailedGeneric}`,
      readyMediaId: null,
    };
  }

  const completed = await requestCompleteMediaUpload({
    familyId: params.familyId,
    uploadId,
    idempotencyKey: crypto.randomUUID(),
  });
  if (!completed.ok) {
    await cancelMediaUpload({ familyId: params.familyId, uploadId });
    return {
      status: "failed",
      message: `${MEMBER_IMAGE_CONTENT.processingErrorPrefix}${formatApiErrorNotice(completed.error)}`,
      readyMediaId: null,
    };
  }
  if (completed.data.status === "duplicate_choice_required") {
    return {
      status: "duplicate",
      uploadId: completed.data.uploadId,
      candidates: completed.data.duplicateCandidates,
    };
  }

  const attached = await attachNewMemberImage({
    familyId: params.familyId,
    memberId: params.memberId,
    kind: params.kind,
    mediaId: completed.data.mediaId,
    expectedProfileRevision: params.expectedProfileRevision,
  });
  if (attached.status === "failed") {
    return { status: "failed", message: attached.message, readyMediaId: attached.readyMediaId };
  }
  return attached;
}
