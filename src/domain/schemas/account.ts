import { z } from "zod";
import { AUTH_POLICY } from "@/domain/constants/auth";

export const usernameSchema = z
  .string()
  .min(AUTH_POLICY.usernameMinLength)
  .max(AUTH_POLICY.usernameMaxLength)
  .regex(/^[a-zA-Z0-9_.]+$/);

export const createPendingUserInputSchema = z
  .object({
    username: usernameSchema,
  })
  .strict();

export type CreatePendingUserInput = z.infer<typeof createPendingUserInputSchema>;
