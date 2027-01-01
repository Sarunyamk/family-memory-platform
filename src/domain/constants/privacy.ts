export const PRIVACY_REQUEST_TYPES = [
  "access_export",
  "correction",
  "deletion",
  "hide",
  "consent_withdraw",
  "other",
] as const;
export type PrivacyRequestType = (typeof PRIVACY_REQUEST_TYPES)[number];

export const PRIVACY_REQUEST_REQUESTER_KINDS = ["user", "member_without_user", "contact"] as const;
export type PrivacyRequestRequesterKind = (typeof PRIVACY_REQUEST_REQUESTER_KINDS)[number];

export const PRIVACY_REQUEST_CHANNELS = [
  "in_app_user",
  "in_app_family",
  "email",
  "contact",
] as const;
export type PrivacyRequestChannel = (typeof PRIVACY_REQUEST_CHANNELS)[number];

/** Admin/Ops intake channels for requests received outside the app (ADR-0037). */
export const PRIVACY_REQUEST_INTAKE_CHANNELS = ["email", "contact"] as const;
export type PrivacyRequestIntakeChannel = (typeof PRIVACY_REQUEST_INTAKE_CHANNELS)[number];

export const PRIVACY_REQUEST_STATES = [
  "received",
  "triage",
  "awaiting_requester",
  "in_progress",
  "resolved",
  "rejected",
  "withdrawn",
] as const;
export type PrivacyRequestState = (typeof PRIVACY_REQUEST_STATES)[number];

export const PRIVACY_REQUEST_OPEN_STATES = [
  "received",
  "triage",
  "awaiting_requester",
  "in_progress",
] as const;
export type PrivacyRequestOpenState = (typeof PRIVACY_REQUEST_OPEN_STATES)[number];

export const PRIVACY_REQUEST_CLOSED_STATES = ["resolved", "rejected", "withdrawn"] as const;
export type PrivacyRequestClosedState = (typeof PRIVACY_REQUEST_CLOSED_STATES)[number];

/** 7 calendar days (168 hours) from received per ADR-0037 / ADR-0041. */
export const PRIVACY_REQUEST_SLA_HOURS = 168;
export const PRIVACY_REQUEST_SUMMARY_MAX_LENGTH = 1000;
export const PRIVACY_REQUEST_REASON_MAX_LENGTH = 500;
export const PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH = 64;
export const PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH = 1000;
export const PRIVACY_REQUEST_TARGET_REFS_MAX = 20;
export const PRIVACY_REQUEST_TARGET_RESOURCE_TYPE_MAX_LENGTH = 64;
export const PRIVACY_REQUEST_TARGET_RESOURCE_ID_MAX_LENGTH = 128;
export const PRIVACY_REQUEST_LIST_DEFAULT_LIMIT = 20;
export const PRIVACY_REQUEST_LIST_MAX_LIMIT = 100;

/** Staff assignment recorded when a Super Admin picks up a received request. */
export const PRIVACY_REQUEST_DEFAULT_ASSIGNED_ROLE = "platform_super_admin";

/** Family roles allowed to submit/help Member-without-User requests (ADR-0037). */
export const PRIVACY_REQUEST_FAMILY_HELPER_ROLES = ["family_owner", "family_editor"] as const;
export type PrivacyRequestFamilyHelperRole = (typeof PRIVACY_REQUEST_FAMILY_HELPER_ROLES)[number];

export const PRIVACY_REQUEST_AUDIT_ACTIONS = {
  created: "privacy_request_created",
  transition: "privacy_request_transition",
} as const;
