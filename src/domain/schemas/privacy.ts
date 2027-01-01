import { z } from "zod";
import {
  PRIVACY_REQUEST_INTAKE_CHANNELS,
  PRIVACY_REQUEST_LIST_MAX_LIMIT,
  PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH,
  PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH,
  PRIVACY_REQUEST_REASON_MAX_LENGTH,
  PRIVACY_REQUEST_REQUESTER_KINDS,
  PRIVACY_REQUEST_STATES,
  PRIVACY_REQUEST_SUMMARY_MAX_LENGTH,
  PRIVACY_REQUEST_TARGET_REFS_MAX,
  PRIVACY_REQUEST_TARGET_RESOURCE_ID_MAX_LENGTH,
  PRIVACY_REQUEST_TARGET_RESOURCE_TYPE_MAX_LENGTH,
  PRIVACY_REQUEST_TYPES,
} from "../constants/privacy";

export const privacyRequestTargetRefSchema = z
  .object({
    resourceType: z
      .string()
      .trim()
      .min(1)
      .max(PRIVACY_REQUEST_TARGET_RESOURCE_TYPE_MAX_LENGTH)
      .regex(/^[a-z][a-z0-9_]*$/),
    resourceId: z
      .string()
      .trim()
      .min(1)
      .max(PRIVACY_REQUEST_TARGET_RESOURCE_ID_MAX_LENGTH)
      .regex(/^[A-Za-z0-9_-]+$/),
  })
  .strict();

const privacyRequestTargetRefsSchema = z
  .array(privacyRequestTargetRefSchema)
  .max(PRIVACY_REQUEST_TARGET_REFS_MAX)
  .optional();
const privacyRequestSummarySchema = z
  .string()
  .trim()
  .max(PRIVACY_REQUEST_SUMMARY_MAX_LENGTH)
  .optional();
const privacyRequestRevisionSchema = z.number().int().positive();
const privacyRequestReasonSchema = z.string().trim().min(1).max(PRIVACY_REQUEST_REASON_MAX_LENGTH);
const privacyRequestOptionalReasonSchema = z
  .string()
  .trim()
  .max(PRIVACY_REQUEST_REASON_MAX_LENGTH)
  .optional();
const privacyRequestOutcomeCodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH);
const privacyRequestOutcomeSummarySchema = z
  .string()
  .trim()
  .max(PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH)
  .optional();

export const createMyPrivacyRequestInputSchema = z
  .object({
    type: z.enum(PRIVACY_REQUEST_TYPES),
    targetRefs: privacyRequestTargetRefsSchema,
    summary: privacyRequestSummarySchema,
  })
  .strict();

export const withdrawMyPrivacyRequestInputSchema = z
  .object({
    expectedRequestRevision: privacyRequestRevisionSchema,
  })
  .strict();

export const createAdminPrivacyRequestInputSchema = z
  .object({
    type: z.enum(PRIVACY_REQUEST_TYPES),
    channel: z.enum(PRIVACY_REQUEST_INTAKE_CHANNELS),
    subjectMemberId: z.string().uuid().optional(),
    familyId: z.string().uuid().optional(),
    targetRefs: privacyRequestTargetRefsSchema,
    summary: privacyRequestSummarySchema,
  })
  .strict();

export const createFamilyPrivacyRequestInputSchema = z
  .object({
    memberId: z.string().uuid(),
    type: z.enum(PRIVACY_REQUEST_TYPES),
    targetRefs: privacyRequestTargetRefsSchema,
    summary: privacyRequestSummarySchema,
  })
  .strict();

export const triagePrivacyRequestInputSchema = z
  .object({
    expectedRequestRevision: privacyRequestRevisionSchema,
  })
  .strict();

export const awaitRequesterPrivacyRequestInputSchema = z
  .object({
    expectedRequestRevision: privacyRequestRevisionSchema,
    reason: privacyRequestReasonSchema,
  })
  .strict();

export const startPrivacyRequestInputSchema = z
  .object({
    expectedRequestRevision: privacyRequestRevisionSchema,
  })
  .strict();

export const resolvePrivacyRequestInputSchema = z
  .object({
    expectedRequestRevision: privacyRequestRevisionSchema,
    outcomeCode: privacyRequestOutcomeCodeSchema,
    outcomeSummary: privacyRequestOutcomeSummarySchema,
  })
  .strict();

export const rejectPrivacyRequestInputSchema = z
  .object({
    expectedRequestRevision: privacyRequestRevisionSchema,
    outcomeCode: privacyRequestOutcomeCodeSchema.optional(),
    outcomeSummary: privacyRequestOutcomeSummarySchema,
    reason: privacyRequestOptionalReasonSchema,
  })
  .strict()
  .refine((value) => Boolean(value.outcomeCode ?? value.outcomeSummary), {
    message: "outcomeCode or outcomeSummary is required",
    path: ["outcomeCode"],
  });

export const listAdminPrivacyRequestsQuerySchema = z
  .object({
    state: z.enum(PRIVACY_REQUEST_STATES).optional(),
    type: z.enum(PRIVACY_REQUEST_TYPES).optional(),
    requesterKind: z.enum(PRIVACY_REQUEST_REQUESTER_KINDS).optional(),
    familyId: z.string().uuid().optional(),
    subjectMemberId: z.string().uuid().optional(),
    cursor: z.string().min(1).max(512).optional(),
    limit: z.coerce.number().int().min(1).max(PRIVACY_REQUEST_LIST_MAX_LIMIT).optional(),
  })
  .strict();

export type CreateMyPrivacyRequestInput = z.infer<typeof createMyPrivacyRequestInputSchema>;
export type WithdrawMyPrivacyRequestInput = z.infer<typeof withdrawMyPrivacyRequestInputSchema>;
export type CreateAdminPrivacyRequestInput = z.infer<typeof createAdminPrivacyRequestInputSchema>;
export type CreateFamilyPrivacyRequestInput = z.infer<typeof createFamilyPrivacyRequestInputSchema>;
export type TriagePrivacyRequestInput = z.infer<typeof triagePrivacyRequestInputSchema>;
export type AwaitRequesterPrivacyRequestInput = z.infer<
  typeof awaitRequesterPrivacyRequestInputSchema
>;
export type StartPrivacyRequestInput = z.infer<typeof startPrivacyRequestInputSchema>;
export type ResolvePrivacyRequestInput = z.infer<typeof resolvePrivacyRequestInputSchema>;
export type RejectPrivacyRequestInput = z.infer<typeof rejectPrivacyRequestInputSchema>;
export type ListAdminPrivacyRequestsQuery = z.infer<typeof listAdminPrivacyRequestsQuerySchema>;
