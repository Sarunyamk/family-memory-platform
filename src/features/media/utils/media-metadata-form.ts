import type { MediaSourceMetadataView } from "../types";

export type MediaMetadataFormValues = {
  name: string;
  photoDate: string;
  tagMemberIds: string[];
};

export type MediaMetadataInputPayload = {
  name: string | null;
  photoDate: string | null;
  tagMemberIds: string[];
};

export function metadataToFormValues(metadata: MediaSourceMetadataView): MediaMetadataFormValues {
  return {
    name: metadata.name ?? "",
    photoDate: metadata.photoDate ?? "",
    tagMemberIds: [...metadata.tagMemberIds],
  };
}

export function formValuesToMetadataPayload(
  values: MediaMetadataFormValues,
): MediaMetadataInputPayload {
  const name = values.name.trim();
  const photoDate = values.photoDate.trim();
  return {
    name: name.length > 0 ? name : null,
    photoDate: photoDate.length > 0 ? photoDate : null,
    tagMemberIds: [...values.tagMemberIds],
  };
}

export function isMetadataFormDirty(
  values: MediaMetadataFormValues,
  metadata: MediaSourceMetadataView,
): boolean {
  const payload = formValuesToMetadataPayload(values);
  if (payload.name !== (metadata.name ?? null)) return true;
  if (payload.photoDate !== (metadata.photoDate ?? null)) return true;
  if (payload.tagMemberIds.length !== metadata.tagMemberIds.length) return true;
  return payload.tagMemberIds.some((id, index) => id !== metadata.tagMemberIds[index]);
}

export function addTagMemberId(current: readonly string[], memberId: string): string[] {
  if (current.includes(memberId)) return [...current];
  return [...current, memberId];
}

export function removeTagMemberId(current: readonly string[], memberId: string): string[] {
  return current.filter((id) => id !== memberId);
}

export type TaggedMemberOption = {
  memberId: string;
  nickname: string;
};

export function resolveTaggedMemberOptions(
  members: readonly TaggedMemberOption[],
  selectedIds: readonly string[],
): { selected: TaggedMemberOption[]; available: TaggedMemberOption[] } {
  const selectedSet = new Set(selectedIds);
  const byId = new Map(members.map((member) => [member.memberId, member]));
  const selected = selectedIds.flatMap((id) => {
    const member = byId.get(id);
    return member ? [member] : [];
  });
  const available = members.filter((member) => !selectedSet.has(member.memberId));
  return { selected, available };
}
