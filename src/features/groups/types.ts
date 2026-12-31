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

export type GroupRoleValue = "group_owner" | "group_editor" | "group_viewer";

export type GroupMemberView = {
  userId: string;
  username: string;
  roles: GroupRoleValue[];
};

export type GroupMemberCandidate = {
  userId: string;
  username: string;
};

export type GroupDetailView = {
  groupId: string;
  familyId: string;
  name: string;
  description: string | null;
  groupRevision: number;
  ownerUserId: string | null;
  members: GroupMemberView[];
};

export type GroupMembershipMutationData = {
  groupId: string;
  userId: string;
  roles: GroupRoleValue[];
  groupRevision: number;
  authorizationRevision: number;
};

export type GroupOwnerMutationData = {
  groupId: string;
  ownerUserId: string;
  groupRevision: number;
  authorizationRevision: number;
};

export type GroupTreeRootMemberOption = {
  memberId: string;
  nickname: string;
  alias: string | null;
};

export type GroupTreeRootState = {
  canManage: boolean;
  treeRevision: number;
  rootMemberIds: string[];
  memberOptions: GroupTreeRootMemberOption[];
};

export type GroupTreeRootMutationData = {
  scope: "group";
  familyId: string;
  groupId: string;
  memberIds: string[];
  treeRevision: number;
};

export type GroupViewerAccess = {
  canManage: boolean;
  isMember: boolean;
  isOwner: boolean;
};
