import {
  validatePassphraseFormat,
  type PassphraseFormatFailureCode,
} from "@/domain/auth/passphrase";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { z } from "zod";
import { LOGIN_CONTENT } from "../constants/login-content";

const PASSPHRASE_FORMAT_MESSAGES: Record<PassphraseFormatFailureCode, string> = {
  REQUIRED: LOGIN_CONTENT.validation.passphraseRequired,
  NON_ASCII: LOGIN_CONTENT.validation.passphraseNonEnglish,
  TOO_SHORT: LOGIN_CONTENT.validation.passphraseTooShort,
  TOO_LONG: LOGIN_CONTENT.validation.passphraseTooLong,
};

export const loginFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, LOGIN_CONTENT.validation.usernameRequired)
    .max(AUTH_POLICY.usernameMaxLength, LOGIN_CONTENT.validation.usernameTooLong),
  // Passphrase is never trimmed; the server enforces the same ASCII/length rule.
  passphrase: z.string().superRefine((value, context) => {
    const validation = validatePassphraseFormat(value);
    if (!validation.ok) {
      context.addIssue({
        code: "custom",
        message: PASSPHRASE_FORMAT_MESSAGES[validation.code],
      });
    }
  }),
  rememberDevice: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
