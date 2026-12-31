export const AUTH_ROUTES = {
  home: "/",
  login: "/login",
  invite: "/invite",
  recovery: "/recovery",
  recoveryCodes: "/recovery/codes",
} as const;

export const AUTH_NEXT_QUERY_PARAM = "next";
export const INVITE_TOKEN_QUERY_PARAM = "token";
export const RECOVERY_TOKEN_QUERY_PARAM = "token";
