import { validatePassphrase, validatePassphraseFormat } from "@/domain/auth/passphrase";
import { z } from "zod";
import { CHANGE_PASSWORD_CONTENT } from "../constants/change-password-content";
import { PASSPHRASE_CONFIRM_MISMATCH } from "../constants/passphrase-content";
import { PASSPHRASE_ERROR_MESSAGES } from "../constants/passphrase-error-messages";

const CURRENT_PASSPHRASE_MESSAGES = {
  REQUIRED: CHANGE_PASSWORD_CONTENT.validation.currentRequired,
  NON_ASCII: CHANGE_PASSWORD_CONTENT.validation.currentNonAscii,
  TOO_SHORT: CHANGE_PASSWORD_CONTENT.validation.currentTooShort,
  TOO_LONG: CHANGE_PASSWORD_CONTENT.validation.currentTooLong,
} as const;

export const changePasswordSchema = z
  .object({
    currentPassphrase: z.string().superRefine((value, context) => {
      const validation = validatePassphraseFormat(value);
      if (!validation.ok) {
        context.addIssue({
          code: "custom",
          message: CURRENT_PASSPHRASE_MESSAGES[validation.code],
        });
      }
    }),
    newPassphrase: z.string().superRefine((value, context) => {
      const validation = validatePassphrase(value);
      if (!validation.ok) {
        context.addIssue({
          code: "custom",
          message: PASSPHRASE_ERROR_MESSAGES[validation.code],
        });
      }
    }),
    confirmPassphrase: z.string().min(1, CHANGE_PASSWORD_CONTENT.validation.confirmRequired),
  })
  .refine(
    (values) => values.newPassphrase.normalize("NFC") === values.confirmPassphrase.normalize("NFC"),
    { message: PASSPHRASE_CONFIRM_MISMATCH, path: ["confirmPassphrase"] },
  );

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
