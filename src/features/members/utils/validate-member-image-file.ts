import { MEDIA_LIMITS } from "@/domain/constants/media";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import { MEMBER_IMAGE_ALLOWED_MIME_TYPES } from "@/features/media/constants/media-ui";

export type MemberImageFileCheck = { ok: true } | { ok: false; message: string };

/** Client-side pre-check only; the server repeats real type/size/content checks. */
export function validateMemberImageFile(file: {
  type: string;
  size: number;
}): MemberImageFileCheck {
  if (file.size <= 0) {
    return { ok: false, message: MEMBER_IMAGE_CONTENT.emptyFileMessage };
  }
  if (
    !MEMBER_IMAGE_ALLOWED_MIME_TYPES.some((allowed) => allowed === file.type.trim().toLowerCase())
  ) {
    return { ok: false, message: MEMBER_IMAGE_CONTENT.invalidTypeMessage };
  }
  if (file.size > MEDIA_LIMITS.imageInputMaxBytes) {
    return { ok: false, message: MEMBER_IMAGE_CONTENT.tooLargeMessage };
  }
  return { ok: true };
}
