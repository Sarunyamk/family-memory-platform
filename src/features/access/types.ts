import type {
  CapabilityName,
  CapabilityScopeName,
  OverrideEffectName,
} from "@/domain/constants/capabilities";

export type AccessMember = {
  userId: string;
  username: string | null;
  status: string;
  roles: string[];
  joinedAt: string;
};

export type AccessGroupOption = {
  groupId: string;
  name: string;
  memberUserIds: string[];
};

export type CapabilityOverrideView = {
  overrideId: string;
  familyId: string;
  userId: string;
  capability: CapabilityName;
  scope: CapabilityScopeName;
  groupId: string | null;
  effect: OverrideEffectName;
  reason: string | null;
  updatedByUserId: string;
  updatedAt: string;
};

export type CapabilityOverridePageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type CapabilityOverrideListData = {
  overrides: CapabilityOverrideView[];
  pageInfo: CapabilityOverridePageInfo;
};

export type UpdateMemberRolesResult = {
  userId: string;
  roles: string[];
  authorizationRevision: number;
};

export type SetCapabilityOverrideResult = {
  override: CapabilityOverrideView;
  authorizationRevision: number;
};

export type DeleteCapabilityOverrideResult = {
  removed: true;
  overrideId: string;
  authorizationRevision: number;
};

export type CapabilityOverrideInput = {
  capability: CapabilityName;
  scope: CapabilityScopeName;
  groupId?: string;
  effect: OverrideEffectName;
  reason?: string;
};
