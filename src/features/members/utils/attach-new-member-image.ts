import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import type { MemberImageKind } from "../types";
import { requestSetMemberImage } from "./request-set-member-image";

export type AttachNewMemberImageResult =
  | { status: "attached"; mediaId: string; profileRevision: number }
  | { status: "failed"; message: string; readyMediaId: string };

/** Attaches an already-ready Media row to a just-created member image slot. */
export async function attachNewMemberImage(params: {
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  mediaId: string;
  expectedProfileRevision: number;
}): Promise<AttachNewMemberImageResult> {
  const result = await requestSetMemberImage({
    familyId: params.familyId,
    memberId: params.memberId,
    kind: params.kind,
    mediaId: params.mediaId,
    expectedProfileRevision: params.expectedProfileRevision,
    idempotencyKey: crypto.randomUUID(),
  });
  if (!result.ok) {
    return {
      status: "failed",
      message: `${MEMBER_IMAGE_CONTENT.savingErrorPrefix}${formatApiErrorNotice(result.error)}`,
      readyMediaId: params.mediaId,
    };
  }
  return {
    status: "attached",
    mediaId: result.data.mediaId ?? params.mediaId,
    profileRevision: result.data.profileRevision,
  };
}
