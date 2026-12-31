export type GroupOwnerView = {
  userId: string;
  username: string | null;
};

export type GroupSummaryView = {
  groupId: string;
  familyId: string;
  name: string;
  description: string | null;
  owner: GroupOwnerView | null;
  memberCount: number;
  groupRevision: number;
  canManage: boolean;
};

export type GroupCreatedData = {
  groupId: string;
  familyId: string;
  name: string;
  description: string | null;
  ownerUserId: string | null;
  groupRevision: number;
  authorizationRevision: number;
};

export type GroupUpdatedData = {
  groupId: string;
  name: string;
  description: string | null;
  groupRevision: number;
  authorizationRevision: number;
};
