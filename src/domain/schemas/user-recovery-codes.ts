import { AUTH_POLICY } from "@/domain/constants/auth";
import { z } from "zod";

const recoveryUsernameSchema = z
  .string()
  .trim()
  .min(
    AUTH_POLICY.usernameMinLength,
    `username ต้องยาวอย่างน้อย ${AUTH_POLICY.usernameMinLength} ตัวอักษร`,
  )
  .max(
    AUTH_POLICY.usernameMaxLength,
    `username ต้องยาวไม่เกิน ${AUTH_POLICY.usernameMaxLength} ตัวอักษร`,
  )
  .regex(/^[a-zA-Z0-9_.]+$/, "username ใช้ได้เฉพาะ a–z, A–Z, 0–9, _ หรือ . เท่านั้น");

const userRecoveryCodeSchema = z
  .string()
  .trim()
  .min(16)
  .max(256)
  .regex(/^[A-Za-z0-9_-]+$/);

export const redeemUserRecoveryCodeInputSchema = z
  .object({
    username: recoveryUsernameSchema,
    code: userRecoveryCodeSchema,
    newPassphrase: z.string().max(1024),
  })
  .strict();

export type RedeemUserRecoveryCodeInput = z.infer<typeof redeemUserRecoveryCodeInputSchema>;
