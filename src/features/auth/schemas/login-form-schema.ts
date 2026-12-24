import { AUTH_POLICY } from "@/domain/constants/auth";
import { z } from "zod";
import { LOGIN_CONTENT } from "../constants/login-content";

export const loginFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, LOGIN_CONTENT.validation.usernameRequired)
    .max(AUTH_POLICY.usernameMaxLength, LOGIN_CONTENT.validation.usernameTooLong),
  // Passphrase is never trimmed or normalized on the client; the server
  // applies NFC and authoritative policy checks.
  passphrase: z
    .string()
    .min(1, LOGIN_CONTENT.validation.passphraseRequired)
    .max(1024, LOGIN_CONTENT.validation.passphraseTooLong),
  rememberDevice: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
