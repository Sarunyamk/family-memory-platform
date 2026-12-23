import type { InvitableFamilyRole } from "@/domain/constants/family-roles";

export type AccountMode = "new" | "existing";

export type IssuedInvitation = {
  invitationId: string;
  expiresAt: string;
  linkToken: string;
  activationCode: string;
};

export type InspectedInvitation = {
  invitationId: string;
  familyName: string;
  memberNickname: string | null;
  roleLabelsToGrant: string[];
  accountMode: AccountMode;
};

export type AcceptedInvitation = {
  invitationId: string;
  familyId: string;
  familyName: string;
  userId: string;
  roles: InvitableFamilyRole[];
  status: "accepted";
  accountMode: AccountMode;
  familyAuthorizationRevision: number;
};

export type DeclinedInvitation = {
  invitationId: string;
  familyId: string;
  familyName: string;
  userId: string;
  status: "declined";
  accountMode: AccountMode;
};

export type RedeemedInvitation = AcceptedInvitation | DeclinedInvitation;
