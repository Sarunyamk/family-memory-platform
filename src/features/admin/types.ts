import type { InvitationDisplayStatus } from "@/lib/constants/invitations";

export type { IssuedInvitationData } from "@/lib/invitations/issued-invitation-data";

export type AdminMembershipSummary = {
  familyId: string;
  familyName: string;
  roles: string[];
};

export type AdminUserView = {
  userId: string;
  username: string;
  status: "active" | "inactive";
  platformRole: "platform_super_admin" | null;
  accountRevision: number;
  hasCredential: boolean;
  memberships: AdminMembershipSummary[];
};

export type AdminInvitationStatus = InvitationDisplayStatus;

export type AdminRecoveryStatus = "pending" | "expired" | "used" | "revoked";

export type AdminRecoveryView = {
  recoveryId: string;
  userId: string;
  username: string;
  status: AdminRecoveryStatus;
  expiresAt: string;
  createdAt: string;
};

export type IssuedRecoveryData = {
  recoveryId: string;
  userId: string;
  username: string;
  linkToken: string;
  activationCode: string;
  expiresAt: string;
};

export type AdminInvitationView = {
  invitationId: string;
  familyId: string;
  familyName: string;
  targetUserId: string;
  targetUsername: string;
  memberId: string | null;
  memberNickname: string | null;
  roles: string[];
  status: AdminInvitationStatus;
  expiresAt: string;
  createdAt: string;
};

export type AdminFamilyMemberOption = {
  memberId: string;
  nickname: string;
  ownerUserId: string | null;
};

export type AdminFamilyOption = {
  familyId: string;
  name: string;
  members: AdminFamilyMemberOption[];
};

export type CreatePendingUserResult = {
  userId: string;
  username: string;
  status: "active";
  accountRevision: number;
};

export type UpdateUserStatusResult = {
  userId: string;
  status: "active" | "inactive";
  accountRevision: number;
};

export type UpdatePlatformRoleResult = {
  userId: string;
  platformRole: "platform_super_admin" | null;
  accountRevision: number;
};
