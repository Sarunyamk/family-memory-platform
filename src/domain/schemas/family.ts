import { z } from "zod";
import { INVITABLE_FAMILY_ROLES } from "@/domain/constants/family-roles";
import { FAMILY_NAME_MAX_LENGTH, FAMILY_TIMEZONE_MAX_LENGTH } from "@/domain/constants/families";
import { isValidTimeZone } from "@/lib/validation/is-valid-time-zone";

export const familyNameSchema = z.string().trim().min(1).max(FAMILY_NAME_MAX_LENGTH);
export const timeZoneSchema = z
  .string()
  .min(1)
  .max(FAMILY_TIMEZONE_MAX_LENGTH)
  .refine(isValidTimeZone, { message: "Invalid IANA timezone" });

export const createFamilyInputSchema = z
  .object({
    name: familyNameSchema,
    timezone: timeZoneSchema.optional(),
  })
  .strict();

export const updateFamilyInputSchema = z
  .object({
    name: familyNameSchema.optional(),
    timezone: timeZoneSchema.optional(),
    expectedRevision: z.number().int().positive(),
  })
  .strict()
  .refine((value) => value.name !== undefined || value.timezone !== undefined, {
    message: "At least one setting is required",
  });

const assignableRoleSchema = z.enum(INVITABLE_FAMILY_ROLES);

export const updateMembershipRolesInputSchema = z
  .object({
    roles: z
      .array(assignableRoleSchema)
      .max(INVITABLE_FAMILY_ROLES.length)
      .refine((roles) => new Set(roles).size === roles.length, {
        message: "Duplicate roles are not allowed",
      }),
    expectedAuthorizationRevision: z.number().int().positive(),
  })
  .strict();

export const removeMembershipInputSchema = z
  .object({
    expectedAuthorizationRevision: z.number().int().positive(),
    confirm: z.boolean().optional(),
  })
  .strict();

export const ownerMutationInputSchema = z
  .object({
    expectedAuthorizationRevision: z.number().int().positive(),
  })
  .strict();

export type CreateFamilyInput = z.infer<typeof createFamilyInputSchema>;
export type UpdateFamilyInput = z.infer<typeof updateFamilyInputSchema>;
export type UpdateMembershipRolesInput = z.infer<typeof updateMembershipRolesInputSchema>;
export type RemoveMembershipInput = z.infer<typeof removeMembershipInputSchema>;
export type OwnerMutationInput = z.infer<typeof ownerMutationInputSchema>;
