import { validatePassphrase } from "@/domain/auth/passphrase";
import { z } from "zod";
import { PASSPHRASE_CONFIRM_MISMATCH } from "../constants/passphrase-content";
import { PASSPHRASE_ERROR_MESSAGES } from "../constants/passphrase-error-messages";
import { RECOVERY_REDEEM_CONTENT } from "../constants/recovery-content";

export const recoveryRedeemSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, RECOVERY_REDEEM_CONTENT.validation.codeRequired)
      .regex(/^\d{6}$/, RECOVERY_REDEEM_CONTENT.validation.codeInvalid),
    newPassphrase: z.string().superRefine((value, context) => {
      const validation = validatePassphrase(value);
      if (!validation.ok) {
        context.addIssue({
          code: "custom",
          message: PASSPHRASE_ERROR_MESSAGES[validation.code],
        });
      }
    }),
    confirmPassphrase: z.string().min(1, RECOVERY_REDEEM_CONTENT.validation.confirmRequired),
  })
  .refine(
    (values) => values.newPassphrase.normalize("NFC") === values.confirmPassphrase.normalize("NFC"),
    { message: PASSPHRASE_CONFIRM_MISMATCH, path: ["confirmPassphrase"] },
  );

export type RecoveryRedeemValues = z.infer<typeof recoveryRedeemSchema>;
