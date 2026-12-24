import { randomUUID } from "node:crypto";

export function createMediaTempObjectKey(params: { familyId: string; uploadId: string }): string {
  return `media/tmp/${params.familyId}/${params.uploadId}/${randomUUID()}`;
}

export function createMediaStoredObjectKey(params: {
  familyId: string;
  mediaId: string;
  slot: string;
  extension: string;
}): string {
  const safeSlot = params.slot.replace(/[^a-z0-9_-]/gi, "_");
  return `media/${params.familyId}/${params.mediaId}/${safeSlot}.${params.extension}`;
}
