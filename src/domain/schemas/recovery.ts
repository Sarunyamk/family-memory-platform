import { z } from "zod";

const recoveryTokenSchema = z
  .string()
  .min(16)
  .max(256)
  .regex(/^[A-Za-z0-9_-]+$/);

const recoveryCodeSchema = z.string().regex(/^\d{6}$/);

export const recoveryRedeemInputSchema = z
  .object({
    token: recoveryTokenSchema,
    code: recoveryCodeSchema,
    newPassphrase: z.string().max(1024),
  })
  .strict();

export type RecoveryRedeemInput = z.infer<typeof recoveryRedeemInputSchema>;
