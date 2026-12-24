import { z } from "zod";

const isoDateSchema = z
  .string()
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)), { message: "Invalid date-time" });

const baseAuditQueryFields = {
  action: z.string().trim().min(1).max(100).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  cursor: z.string().min(1).max(1024).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
};

type AuditRange = { from?: string; to?: string };

function refineRange(value: AuditRange, context: z.RefinementCtx): void {
  if (value.from && value.to && Date.parse(value.from) > Date.parse(value.to)) {
    context.addIssue({
      code: "custom",
      path: ["to"],
      message: "to must not be before from",
    });
  }
}

export const familyAuditQuerySchema = z
  .object(baseAuditQueryFields)
  .strict()
  .superRefine(refineRange);

export const adminAuditQuerySchema = z
  .object({
    ...baseAuditQueryFields,
    familyId: z.string().uuid().optional(),
  })
  .strict()
  .superRefine(refineRange);

export type FamilyAuditQuery = z.infer<typeof familyAuditQuerySchema>;
export type AdminAuditQuery = z.infer<typeof adminAuditQuerySchema>;
