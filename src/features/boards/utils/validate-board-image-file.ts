import { MEDIA_LIMITS } from "@/domain/constants/media";
import { MEMBER_IMAGE_ALLOWED_MIME_TYPES } from "@/features/media/constants/media-ui";
import { BOARDS_CONTENT } from "../constants/boards-content";

export type BoardImageFileCheck = { ok: true } | { ok: false; message: string };

/** Client-side pre-check only; the server repeats real type/size/content checks. */
export function validateBoardImageFile(file: { type: string; size: number }): BoardImageFileCheck {
  if (file.size <= 0) {
    return { ok: false, message: BOARDS_CONTENT.mediaEmptyFile };
  }
  const normalizedType = file.type.trim().toLowerCase();
  if (!MEMBER_IMAGE_ALLOWED_MIME_TYPES.some((allowed) => allowed === normalizedType)) {
    return { ok: false, message: BOARDS_CONTENT.mediaInvalidType };
  }
  if (file.size > MEDIA_LIMITS.imageInputMaxBytes) {
    return { ok: false, message: BOARDS_CONTENT.mediaTooLarge };
  }
  return { ok: true };
}
