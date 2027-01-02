export const AUTH_AUDIT_ACTIONS = {
  accountSessionRevoke: "account_session_revoke",
  accountSessionsRevokeAll: "account_sessions_revoke_all",
  accountSignOut: "account_sign_out",
  accountPasswordChange: "account_password_change",
} as const;

export const AUTH_POLICY = {
  passphraseMinLength: 8,
  passphraseMaxLength: 128,
  usernameMinLength: 3,
  usernameMaxLength: 30,
  reauthWindowSeconds: 600,
  inviteTtlMs: 24 * 60 * 60 * 1000,
  inviteMaxAttempts: 5,
  inviteTokenBytes: 32,
  activationCodeDigits: 6,
  recoveryCodeCount: 10,
  recoveryCodeBytes: 16,
  // Better Auth creates a non-remembered session with a temporary 1-day expiry.
  // Anything at or above two days is treated as a remembered session (30d baseline).
  rememberedSessionMinLifetimeMs: 2 * 24 * 60 * 60 * 1000,
} as const;

export const AUTH_SESSION_POLICY = {
  remembered: {
    absoluteMs: 30 * 24 * 60 * 60 * 1000,
    idleMs: 14 * 24 * 60 * 60 * 1000,
  },
  nonRemembered: {
    absoluteMs: 12 * 60 * 60 * 1000,
    idleMs: 60 * 60 * 1000,
  },
} as const;

export const AUTH_RATE_LIMITS = {
  global: { windowSeconds: 60, max: 100 },
  loginByIp: { windowSeconds: 15 * 60, max: 30 },
  loginByAccount: { windowSeconds: 15 * 60, max: 5 },
  mutationByUser: { windowSeconds: 60, max: 120 },
  mediaAccessByUser: { windowSeconds: 60, max: 300 },
  mediaAccessBurstByUser: { windowSeconds: 10, max: 30 },
  cspReportByIp: { windowSeconds: 60, max: 120 },
  changePassword: { windowSeconds: 15 * 60, max: 5 },
  invitePublicByIp: { windowSeconds: 15 * 60, max: 30 },
  recoveryPublicByIp: { windowSeconds: 15 * 60, max: 30 },
  recoveryCodesPublicByIp: { windowSeconds: 15 * 60, max: 30 },
  // Provisional retry-specific bucket (ADR-0158 left retries outside the
  // 20/hour initiate quota; this caps retry loops separately).
  mediaUploadRetryByUser: { windowSeconds: 60 * 60, max: 20 },
  // Provisional export-create bucket (ADR-0156 proposal: 10/hour/user, shared
  // by user + family export creation; the one-active-job slot lives in the service).
  exportCreateByUser: { windowSeconds: 60 * 60, max: 10 },
} as const;
