import { z } from "zod";
import { INVITABLE_FAMILY_ROLES } from "@/domain/constants/family-roles";
import { usernameSchema } from "@/domain/schemas/account";

const invitableRoleSchema = z.enum(INVITABLE_FAMILY_ROLES);

export const invitationRolesSchema = z
  .array(invitableRoleSchema)
  .min(1)
  .max(INVITABLE_FAMILY_ROLES.length)
  .refine((roles) => new Set(roles).size === roles.length, {
    message: "Duplicate roles are not allowed",
  });

export const issueAdminInvitationInputSchema = z
  .object({
    familyId: z.string().uuid(),
    memberId: z.string().uuid().optional(),
    roles: invitationRolesSchema,
  })
  .strict();

export const issueOwnerInvitationInputSchema = z
  .object({
    username: usernameSchema,
    memberId: z.string().uuid().optional(),
    roles: invitationRolesSchema,
  })
  .strict();

export const inspectInvitationInputSchema = z
  .object({
    token: z
      .string()
      .min(16)
      .max(256)
      .regex(/^[A-Za-z0-9_-]+$/),
    activationCode: z.string().regex(/^\d{6}$/),
  })
  .strict();

export const redeemInvitationInputSchema = inspectInvitationInputSchema
  .extend({
    accept: z.boolean(),
    newPassphrase: z.string().max(1024).optional(),
  })
  .strict();

export type InvitationRole = z.infer<typeof invitableRoleSchema>;
export type IssueAdminInvitationInput = z.infer<typeof issueAdminInvitationInputSchema>;
export type IssueOwnerInvitationInput = z.infer<typeof issueOwnerInvitationInputSchema>;
export type InspectInvitationInput = z.infer<typeof inspectInvitationInputSchema>;
export type RedeemInvitationInput = z.infer<typeof redeemInvitationInputSchema>;
