import { z } from "zod";
import {
  MAX_QUOTA_CEILING,
  QUOTA_FEATURES,
  QUOTA_REQUEST_STATUSES,
} from "@/domain/constants/quotas";

const quotaCeilingSchema = z.number().int().min(0).max(MAX_QUOTA_CEILING);
const optionalReasonSchema = z.string().trim().max(500).optional();

export const quotaFeatureSchema = z.enum(QUOTA_FEATURES);
export const quotaRequestStatusSchema = z.enum(QUOTA_REQUEST_STATUSES);

export const createQuotaRequestInputSchema = z
  .object({
    feature: quotaFeatureSchema,
    requestedCeiling: quotaCeilingSchema,
    reason: optionalReasonSchema,
  })
  .strict();

export const cancelQuotaRequestInputSchema = z
  .object({
    expectedRequestRevision: z.number().int().positive().optional(),
  })
  .strict();

export const approveQuotaRequestInputSchema = z
  .object({
    grantedCeiling: quotaCeilingSchema,
    expectedRequestRevision: z.number().int().positive(),
  })
  .strict();

export const rejectQuotaRequestInputSchema = z
  .object({
    expectedRequestRevision: z.number().int().positive(),
    reason: optionalReasonSchema,
  })
  .strict();

export const listQuotaRequestsQuerySchema = z
  .object({
    status: quotaRequestStatusSchema.optional(),
    feature: quotaFeatureSchema.optional(),
    userId: z.string().uuid().optional(),
    cursor: z.string().min(1).max(512).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const directAdjustQuotaInputSchema = z
  .object({
    ceiling: quotaCeilingSchema,
    expectedRevision: z.number().int().positive(),
  })
  .strict();

export const getFamilyQuotasQuerySchema = z
  .object({
    userId: z.string().uuid().optional(),
  })
  .strict();

export const setStorageCapInputSchema = z
  .object({
    storageCapBytes: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    expectedRevision: z.number().int().positive(),
  })
  .strict();

const storageBytesSchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

export const createStorageRequestInputSchema = z
  .object({
    requestedBytes: storageBytesSchema,
    reason: optionalReasonSchema,
  })
  .strict();

export const cancelStorageRequestInputSchema = z
  .object({
    expectedRequestRevision: z.number().int().positive().optional(),
  })
  .strict();

export const approveStorageRequestInputSchema = z
  .object({
    grantedBytes: storageBytesSchema,
    expectedRequestRevision: z.number().int().positive(),
  })
  .strict();

export const rejectStorageRequestInputSchema = z
  .object({
    expectedRequestRevision: z.number().int().positive(),
    reason: optionalReasonSchema,
  })
  .strict();

export const listStorageRequestsQuerySchema = z
  .object({
    status: quotaRequestStatusSchema.optional(),
    cursor: z.string().min(1).max(512).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export type CreateQuotaRequestInput = z.infer<typeof createQuotaRequestInputSchema>;
export type CancelQuotaRequestInput = z.infer<typeof cancelQuotaRequestInputSchema>;
export type ApproveQuotaRequestInput = z.infer<typeof approveQuotaRequestInputSchema>;
export type RejectQuotaRequestInput = z.infer<typeof rejectQuotaRequestInputSchema>;
export type ListQuotaRequestsQuery = z.infer<typeof listQuotaRequestsQuerySchema>;
export type DirectAdjustQuotaInput = z.infer<typeof directAdjustQuotaInputSchema>;
export type GetFamilyQuotasQuery = z.infer<typeof getFamilyQuotasQuerySchema>;
export type SetStorageCapInput = z.infer<typeof setStorageCapInputSchema>;
export type CreateStorageRequestInput = z.infer<typeof createStorageRequestInputSchema>;
export type CancelStorageRequestInput = z.infer<typeof cancelStorageRequestInputSchema>;
export type ApproveStorageRequestInput = z.infer<typeof approveStorageRequestInputSchema>;
export type RejectStorageRequestInput = z.infer<typeof rejectStorageRequestInputSchema>;
export type ListStorageRequestsQuery = z.infer<typeof listStorageRequestsQuerySchema>;
