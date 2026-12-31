import { validatePassphrase } from "@/domain/auth/passphrase";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { z } from "zod";
import { PASSPHRASE_CONFIRM_MISMATCH } from "../constants/passphrase-content";
import { PASSPHRASE_ERROR_MESSAGES } from "../constants/passphrase-error-messages";
import { RECOVERY_CODE_REDEEM_CONTENT } from "../constants/recovery-code-redeem-content";

const USERNAME_PATTERN = /^[a-zA-Z0-9_.]+$/;
const RECOVERY_CODE_PATTERN = /^[A-Za-z0-9_-]{22}$/;

export const recoveryCodeRedeemSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, RECOVERY_CODE_REDEEM_CONTENT.validation.usernameRequired)
      .min(AUTH_POLICY.usernameMinLength, RECOVERY_CODE_REDEEM_CONTENT.validation.usernameInvalid)
      .max(AUTH_POLICY.usernameMaxLength, RECOVERY_CODE_REDEEM_CONTENT.validation.usernameInvalid)
      .regex(USERNAME_PATTERN, RECOVERY_CODE_REDEEM_CONTENT.validation.usernameInvalid),
    code: z
      .string()
      .trim()
      .min(1, RECOVERY_CODE_REDEEM_CONTENT.validation.codeRequired)
      .regex(RECOVERY_CODE_PATTERN, RECOVERY_CODE_REDEEM_CONTENT.validation.codeInvalid),
    newPassphrase: z.string().superRefine((value, context) => {
      const validation = validatePassphrase(value);
      if (!validation.ok) {
        context.addIssue({
          code: "custom",
          message: PASSPHRASE_ERROR_MESSAGES[validation.code],
        });
      }
    }),
    confirmPassphrase: z.string().min(1, RECOVERY_CODE_REDEEM_CONTENT.validation.confirmRequired),
  })
  .refine(
    (values) => values.newPassphrase.normalize("NFC") === values.confirmPassphrase.normalize("NFC"),
    { message: PASSPHRASE_CONFIRM_MISMATCH, path: ["confirmPassphrase"] },
  );

export type RecoveryCodeRedeemValues = z.infer<typeof recoveryCodeRedeemSchema>;
