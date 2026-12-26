import type { MediaPurpose, MediaUploadContextType } from "@/domain/constants/media";

export const PROFILE_MEDIA_PURPOSES = [
  "profile_portrait",
  "profile_card_image",
] as const satisfies readonly MediaPurpose[];

const MEMORY_DUPLICATE_UPLOAD_PURPOSES = [
  "memory_cover",
  "memory_scene_image",
] as const satisfies readonly MediaPurpose[];

const MEMORY_SCENE_DUPLICATE_PURPOSES = [
  "memory_scene_image",
] as const satisfies readonly MediaPurpose[];

const MEMORY_COVER_DUPLICATE_PURPOSES = [
  "memory_cover",
  "memory_scene_image",
] as const satisfies readonly MediaPurpose[];

export type DuplicateUploadRef = {
  contextType: MediaUploadContextType;
  contextId: string;
  purpose: MediaPurpose;
};

export type DuplicateCandidateMediaRow = {
  type: string;
  status: string;
  visibility: string;
  consentHold: boolean;
  purpose: string;
  upload: {
    contextType: string;
    contextId: string;
    purpose: string | null;
  } | null;
};

export function isProfileDuplicateUpload(
  upload: Pick<DuplicateUploadRef, "contextType" | "purpose">,
): boolean {
  return (
    upload.contextType === "member" &&
    (PROFILE_MEDIA_PURPOSES as readonly string[]).includes(upload.purpose)
  );
}

function isMemoryDuplicateUpload(
  upload: Pick<DuplicateUploadRef, "contextType" | "purpose">,
): boolean {
  return (
    upload.contextType === "memory_draft" &&
    (MEMORY_DUPLICATE_UPLOAD_PURPOSES as readonly string[]).includes(upload.purpose)
  );
}

/** Exact-byte duplicate detection currently applies to image uploads only. */
export function supportsDuplicateImageCheck(
  upload: Pick<DuplicateUploadRef, "contextType" | "purpose">,
): boolean {
  return isProfileDuplicateUpload(upload) || isMemoryDuplicateUpload(upload);
}

function isProfileCandidate(media: DuplicateCandidateMediaRow): boolean {
  return (
    (PROFILE_MEDIA_PURPOSES as readonly string[]).includes(media.purpose) &&
    media.upload?.contextType === "member" &&
    media.upload.purpose !== null &&
    (PROFILE_MEDIA_PURPOSES as readonly string[]).includes(media.upload.purpose)
  );
}

export function isDuplicateCandidateForUpload(
  upload: DuplicateUploadRef,
  media: DuplicateCandidateMediaRow,
): boolean {
  if (
    media.type !== "image" ||
    media.status !== "ready" ||
    media.visibility !== "visible" ||
    media.consentHold
  ) {
    return false;
  }
  if (isProfileDuplicateUpload(upload)) return isProfileCandidate(media);
  if (!isMemoryDuplicateUpload(upload)) return false;
  if (isProfileCandidate(media)) return true;
  if (
    media.upload?.contextType !== "memory_draft" ||
    media.upload.contextId !== upload.contextId ||
    media.upload.purpose === null ||
    media.upload.purpose !== media.purpose
  ) {
    return false;
  }
  const allowed =
    upload.purpose === "memory_cover"
      ? MEMORY_COVER_DUPLICATE_PURPOSES
      : MEMORY_SCENE_DUPLICATE_PURPOSES;
  return (allowed as readonly string[]).includes(media.purpose);
}

export function duplicateCandidatePurposesForUpload(
  upload: Pick<DuplicateUploadRef, "contextType" | "purpose">,
): readonly MediaPurpose[] | null {
  if (isProfileDuplicateUpload(upload)) return PROFILE_MEDIA_PURPOSES;
  if (!isMemoryDuplicateUpload(upload)) return null;
  return upload.purpose === "memory_cover"
    ? [...PROFILE_MEDIA_PURPOSES, ...MEMORY_COVER_DUPLICATE_PURPOSES]
    : [...PROFILE_MEDIA_PURPOSES, ...MEMORY_SCENE_DUPLICATE_PURPOSES];
}
