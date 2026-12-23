import { z } from "zod";
import { CAPABILITIES, CAPABILITY_SCOPES } from "@/domain/constants/capabilities";

export const capabilityNameSchema = z.enum(CAPABILITIES);
export const capabilityScopeSchema = z.enum(["family", "group"]);
export const capabilityEffectSchema = z.enum(["allow", "deny"]);

export const setCapabilityOverrideInputSchema = z
  .object({
    capability: capabilityNameSchema,
    scope: capabilityScopeSchema,
    groupId: z.string().uuid().nullable().optional(),
    effect: capabilityEffectSchema,
    expectedAuthorizationRevision: z.number().int().positive(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const allowedScopes = CAPABILITY_SCOPES[value.capability] as readonly string[];
    if (!allowedScopes.includes(value.scope)) {
      context.addIssue({
        code: "custom",
        path: ["scope"],
        message: "Capability does not support this scope",
      });
    }
    if (value.scope === "group" && !value.groupId) {
      context.addIssue({
        code: "custom",
        path: ["groupId"],
        message: "groupId is required for group scope",
      });
    }
    if (value.scope === "family" && value.groupId) {
      context.addIssue({
        code: "custom",
        path: ["groupId"],
        message: "groupId is not allowed for family scope",
      });
    }
  });

export const deleteCapabilityOverrideInputSchema = z
  .object({
    expectedAuthorizationRevision: z.number().int().positive(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const listCapabilityOverridesQuerySchema = z
  .object({
    userId: z.string().uuid().optional(),
    cursor: z.string().min(1).max(512).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export type SetCapabilityOverrideInput = z.infer<typeof setCapabilityOverrideInputSchema>;
export type DeleteCapabilityOverrideInput = z.infer<typeof deleteCapabilityOverrideInputSchema>;
export type ListCapabilityOverridesQuery = z.infer<typeof listCapabilityOverridesQuerySchema>;
