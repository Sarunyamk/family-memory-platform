import { z } from "zod";
import { MAX_QUOTA_CEILING, QUOTA_FEATURES } from "@/domain/constants/quotas";
import { QUOTA_CONTENT } from "../constants/quotas-content";

const ceilingTextSchema = z
  .string()
  .trim()
  .min(1, QUOTA_CONTENT.requestValidation.ceilingRequired)
  .regex(/^\d+$/, QUOTA_CONTENT.requestValidation.ceilingInvalid)
  .refine(
    (value) => Number(value) <= MAX_QUOTA_CEILING,
    QUOTA_CONTENT.requestValidation.ceilingInvalid,
  );

export const quotaRequestFormSchema = z.object({
  feature: z.enum(QUOTA_FEATURES),
  requestedCeiling: ceilingTextSchema,
  reason: z.string().trim().max(500, QUOTA_CONTENT.requestValidation.reasonTooLong),
});

export type QuotaRequestFormValues = z.infer<typeof quotaRequestFormSchema>;
