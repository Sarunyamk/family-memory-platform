import type { InvitationDisplayStatus } from "@/lib/constants/invitations";
import type { IssuedInvitationData } from "@/lib/invitations/issued-invitation-data";

export type { IssuedInvitationData };

export type FamilyInvitationView = {
  invitationId: string;
  familyId: string;
  targetUserId: string;
  targetUsername: string;
  memberId: string | null;
  memberNickname: string | null;
  roles: string[];
  status: InvitationDisplayStatus;
  expiresAt: string;
  createdAt: string;
};

export type FamilyUnlinkedMemberOption = {
  memberId: string;
  nickname: string;
};

export type FamilyInvitationCreateInput = {
  username: string;
  memberId?: string;
  roles: readonly ("family_editor" | "family_viewer")[];
};
