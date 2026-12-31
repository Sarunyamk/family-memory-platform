export const AUTH_API_PATHS = {
  signInUsername: "/api/auth/sign-in/username",
  signOut: "/api/auth/sign-out",
  changePassword: "/api/auth/change-password",
  invitationInspect: "/api/auth/invitations/inspect",
  invitationRedeem: "/api/auth/invitations/redeem",
  recoveryRedeem: "/api/auth/recovery/redeem",
  recoveryCodeRedeem: "/api/auth/recovery-codes/redeem",
} as const;
