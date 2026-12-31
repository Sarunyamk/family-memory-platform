import { z } from "zod";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { INVITABLE_FAMILY_ROLES } from "@/domain/constants/family-roles";
import { FAMILY_INVITATIONS_CONTENT } from "../constants/family-invitations-content";

export const ownerInvitationFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, FAMILY_INVITATIONS_CONTENT.validation.usernameRequired)
    .refine(
      (value) =>
        value.length >= AUTH_POLICY.usernameMinLength &&
        value.length <= AUTH_POLICY.usernameMaxLength &&
        /^[a-zA-Z0-9_.]+$/.test(value),
      FAMILY_INVITATIONS_CONTENT.validation.usernameInvalid,
    ),
  roles: z
    .array(z.enum(INVITABLE_FAMILY_ROLES))
    .min(1, FAMILY_INVITATIONS_CONTENT.validation.rolesRequired),
});

export type OwnerInvitationFormValues = z.infer<typeof ownerInvitationFormSchema>;
