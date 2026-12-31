import { z } from "zod";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";

export const adminCreateUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, ADMIN_ACCOUNTS_CONTENT.createUserValidation.required)
    .refine(
      (value) =>
        value.length >= AUTH_POLICY.usernameMinLength &&
        value.length <= AUTH_POLICY.usernameMaxLength &&
        /^[a-zA-Z0-9_.]+$/.test(value),
      ADMIN_ACCOUNTS_CONTENT.createUserValidation.invalid,
    ),
});

export type AdminCreateUserValues = z.infer<typeof adminCreateUserSchema>;
