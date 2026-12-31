import type { ApiErrorPayload } from "@/lib/api/api-envelope";

export type AuthRequestResult<T> = { ok: true; data: T } | { ok: false; error: ApiErrorPayload };

export type SignInInput = {
  username: string;
  password: string;
  rememberMe: boolean;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions: boolean;
};

export type RecoveryRedeemData = {
  recovered: true;
};

export type RecoveryRedeemInput = {
  token: string;
  code: string;
  newPassphrase: string;
};

export type RecoveryCodeRedeemInput = {
  username: string;
  code: string;
  newPassphrase: string;
};

export type RecoveryCodeRedeemData = {
  recovered: true;
  recoveryCodes: string[];
  count: number;
};

export type InvitationInspectionData = {
  invitationId: string;
  familyName: string;
  memberNickname: string | null;
  roleLabelsToGrant: string[];
  accountMode: "new" | "existing";
};

export type InvitationRedemptionData = {
  invitationId: string;
  familyId: string;
  familyName: string;
  userId: string;
  status: "accepted" | "declined";
  accountMode: "new" | "existing";
  roles?: string[];
  familyAuthorizationRevision?: number;
};

export type InviteInspectionPayload = {
  token: string;
  activationCode: string;
  inspection: InvitationInspectionData;
};

export type InviteFlowStage =
  | { kind: "inspect" }
  | ({ kind: "details" } & InviteInspectionPayload)
  | { kind: "accepted"; result: InvitationRedemptionData }
  | { kind: "declined"; result: InvitationRedemptionData };
