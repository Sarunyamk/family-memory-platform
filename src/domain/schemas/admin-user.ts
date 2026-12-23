import { z } from "zod";

export const updateUserStatusInputSchema = z
  .object({
    status: z.enum(["active", "inactive"]),
    expectedRevision: z.number().int().positive().optional(),
  })
  .strict();

export const updatePlatformRoleInputSchema = z
  .object({
    role: z.literal("platform_super_admin").nullable(),
    expectedRevision: z.number().int().positive(),
  })
  .strict();

export type UpdateUserStatusInput = z.infer<typeof updateUserStatusInputSchema>;
export type UpdatePlatformRoleInput = z.infer<typeof updatePlatformRoleInputSchema>;
