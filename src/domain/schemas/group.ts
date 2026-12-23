import { z } from "zod";
import { ASSIGNABLE_GROUP_ROLES } from "@/domain/constants/family-roles";

export const groupNameSchema = z.string().trim().min(1).max(100);
export const groupDescriptionSchema = z.string().trim().max(500);
const assignableGroupRoleSchema = z.enum(ASSIGNABLE_GROUP_ROLES);

export const createGroupInputSchema = z
  .object({
    name: groupNameSchema,
    description: groupDescriptionSchema.optional(),
    ownerUserId: z.string().uuid().optional(),
  })
  .strict();

export const updateGroupInputSchema = z
  .object({
    name: groupNameSchema.optional(),
    description: groupDescriptionSchema.nullable().optional(),
    expectedGroupRevision: z.number().int().positive(),
  })
  .strict()
  .refine((value) => value.name !== undefined || value.description !== undefined, {
    message: "At least one field is required",
  });

export const groupRevisionInputSchema = z
  .object({
    expectedGroupRevision: z.number().int().positive(),
  })
  .strict();

export const addGroupMembershipInputSchema = z
  .object({
    userId: z.string().uuid(),
    roles: z
      .array(assignableGroupRoleSchema)
      .min(1)
      .max(ASSIGNABLE_GROUP_ROLES.length)
      .refine((roles) => new Set(roles).size === roles.length, {
        message: "Duplicate roles are not allowed",
      })
      .optional(),
  })
  .strict();

export const updateGroupMembershipInputSchema = z
  .object({
    roles: z
      .array(assignableGroupRoleSchema)
      .max(ASSIGNABLE_GROUP_ROLES.length)
      .refine((roles) => new Set(roles).size === roles.length, {
        message: "Duplicate roles are not allowed",
      }),
    expectedGroupRevision: z.number().int().positive(),
  })
  .strict();

export const assignGroupOwnerInputSchema = z
  .object({
    userId: z.string().uuid(),
    expectedGroupRevision: z.number().int().positive(),
  })
  .strict();

export type CreateGroupInput = z.infer<typeof createGroupInputSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupInputSchema>;
export type GroupRevisionInput = z.infer<typeof groupRevisionInputSchema>;
export type AddGroupMembershipInput = z.infer<typeof addGroupMembershipInputSchema>;
export type UpdateGroupMembershipInput = z.infer<typeof updateGroupMembershipInputSchema>;
export type AssignGroupOwnerInput = z.infer<typeof assignGroupOwnerInputSchema>;
