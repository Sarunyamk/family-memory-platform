import { z } from "zod";
import {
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

export const createMyPrivacyRequestInputSchema = z
  .object({
    type: z.enum(PRIVACY_REQUEST_TYPES),
    targetRefs: z
      .array(privacyRequestTargetRefSchema)
      .max(PRIVACY_REQUEST_TARGET_REFS_MAX)
      .optional(),
    summary: z.string().trim().max(PRIVACY_REQUEST_SUMMARY_MAX_LENGTH).optional(),
  })
  .strict();

export const withdrawMyPrivacyRequestInputSchema = z
  .object({
    expectedRequestRevision: z.number().int().positive(),
  })
  .strict();

export type CreateMyPrivacyRequestInput = z.infer<typeof createMyPrivacyRequestInputSchema>;
export type WithdrawMyPrivacyRequestInput = z.infer<typeof withdrawMyPrivacyRequestInputSchema>;
