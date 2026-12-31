import {
  requestMediaUploadDuplicateChoice,
  type DuplicateChoiceRequestInput,
} from "@/features/media/utils/request-media-upload-duplicate-choice";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import type { MemberImageKind } from "../types";
import { attachNewMemberImage } from "./attach-new-member-image";

export type ResolveNewMemberImageDuplicateResult =
  | { status: "attached"; mediaId: string; profileRevision: number }
  | { status: "failed"; message: string; readyMediaId: string }
  | { status: "unresolved"; message: string };

/**
 * Resolves a duplicate image detected during create-image upload with the
 * user's explicit use-existing/upload-new choice, then attaches the media.
 */
export async function resolveNewMemberImageDuplicate(params: {
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  uploadId: string;
  input: DuplicateChoiceRequestInput;
  expectedProfileRevision: number;
}): Promise<ResolveNewMemberImageDuplicateResult> {
  const resolved = await requestMediaUploadDuplicateChoice({
    familyId: params.familyId,
    uploadId: params.uploadId,
    input: params.input,
    idempotencyKey: crypto.randomUUID(),
  });
  if (!resolved.ok) {
    return {
      status: "unresolved",
      message: `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(resolved.error)}`,
    };
  }
  const attached = await attachNewMemberImage({
    familyId: params.familyId,
    memberId: params.memberId,
    kind: params.kind,
    mediaId: resolved.data.mediaId,
    expectedProfileRevision: params.expectedProfileRevision,
  });
  if (attached.status === "failed") {
    return { status: "failed", message: attached.message, readyMediaId: attached.readyMediaId };
  }
  return attached;
}
