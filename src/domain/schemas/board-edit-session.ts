import { z } from "zod";

const uuidSchema = z.string().uuid();

export const boardEditSessionAcquireInputSchema = z
  .object({
    clientInstanceId: uuidSchema,
    connectionId: uuidSchema.optional(),
  })
  .strict();

export const boardEditSessionRenewInputSchema = z
  .object({
    editSessionId: uuidSchema,
    clientInstanceId: uuidSchema,
    connectionId: uuidSchema.optional(),
  })
  .strict();

export const boardEditSessionReleaseInputSchema = z
  .object({
    editSessionId: uuidSchema,
    clientInstanceId: uuidSchema,
  })
  .strict();

export const boardEditSessionViewSchema = z
  .object({
    editSessionId: uuidSchema,
    objectId: uuidSchema,
    objectRevision: z.number().int().positive(),
    expiresAt: z.string().min(1),
  })
  .strict();

export const boardEditSessionRenewViewSchema = z
  .object({
    editSessionId: uuidSchema,
    expiresAt: z.string().min(1),
  })
  .strict();

export const boardEditSessionSummaryItemSchema = z
  .object({
    objectId: uuidSchema,
    editSessionId: uuidSchema,
    actorUserId: uuidSchema,
    actorDisplayName: z.string().min(1),
    expiresAt: z.string().min(1),
  })
  .strict();

export const boardEditSessionSummarySchema = z
  .object({
    sessions: z.array(boardEditSessionSummaryItemSchema),
  })
  .strict();

export type BoardEditSessionAcquireInput = z.infer<typeof boardEditSessionAcquireInputSchema>;
export type BoardEditSessionRenewInput = z.infer<typeof boardEditSessionRenewInputSchema>;
export type BoardEditSessionReleaseInput = z.infer<typeof boardEditSessionReleaseInputSchema>;
export type BoardEditSessionView = z.infer<typeof boardEditSessionViewSchema>;
export type BoardEditSessionRenewView = z.infer<typeof boardEditSessionRenewViewSchema>;
export type BoardEditSessionSummaryItem = z.infer<typeof boardEditSessionSummaryItemSchema>;
export type BoardEditSessionSummary = z.infer<typeof boardEditSessionSummarySchema>;
