import { validatePassphrase } from "@/domain/auth/passphrase";
import { z } from "zod";
import { INVITE_CONTENT } from "../constants/invite-content";
import { PASSPHRASE_CONFIRM_MISMATCH } from "../constants/passphrase-content";
import { PASSPHRASE_ERROR_MESSAGES } from "../constants/passphrase-error-messages";

export const inviteNewAccountSchema = z
  .object({
    newPassphrase: z.string().superRefine((value, ctx) => {
      const validation = validatePassphrase(value);
      if (!validation.ok) {
        ctx.addIssue({ code: "custom", message: PASSPHRASE_ERROR_MESSAGES[validation.code] });
      }
    }),
    confirmPassphrase: z.string().min(1, INVITE_CONTENT.newAccount.validation.confirmRequired),
  })
  .refine(
    (values) => values.newPassphrase.normalize("NFC") === values.confirmPassphrase.normalize("NFC"),
    { message: PASSPHRASE_CONFIRM_MISMATCH, path: ["confirmPassphrase"] },
  );

export type InviteNewAccountValues = z.infer<typeof inviteNewAccountSchema>;
