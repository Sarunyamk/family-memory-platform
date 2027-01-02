import type { MemberLifeStatus } from "@/domain/constants/members";
import type { RelationshipKind, RelationshipSubtype } from "@/domain/constants/relationships";
import type { TreeLayoutMetrics } from "@/domain/tree/tree-layout";

export type TreePdfImageMimeType = "image/jpeg" | "image/png";

export type TreePdfMemberImageView = {
  mediaId: string;
  mediaRevision: number;
  storageKey: string;
  mimeType: TreePdfImageMimeType;
};

export type TreePdfImageAsset = {
  bytes: Uint8Array;
  mimeType: TreePdfImageMimeType;
};

export type TreePdfMemberView = {
  memberId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  deathYear: number | null;
  lifeStatus: MemberLifeStatus;
  effectiveGeneration: number;
  position: { x: number; y: number };
  displayImage: TreePdfMemberImageView | null;
};

export type TreePdfRelationshipView = {
  relationshipId: string;
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
  roleLabel: string | null;
};

export type TreePdfModel = {
  familyName: string;
  scopeLabel: string;
  generatedAt: string;
  expiresAt: string;
  members: readonly TreePdfMemberView[];
  relationships: readonly TreePdfRelationshipView[];
  layout: TreeLayoutMetrics;
};
