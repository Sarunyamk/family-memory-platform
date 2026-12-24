import { z } from "zod";
import {
  RELATIONSHIP_KINDS,
  RELATIONSHIP_LIMITS,
  RELATIONSHIP_SUBTYPES,
  RELATIONSHIP_SUBTYPES_BY_KIND,
  RELATIONSHIP_YEAR_BOUNDS,
} from "@/domain/constants/relationships";
import { TREE_LIMITS } from "@/domain/constants/tree";

const relationshipSubtypeSchema = z.enum(RELATIONSHIP_SUBTYPES);
const relationshipYearSchema = z
  .number()
  .int()
  .min(RELATIONSHIP_YEAR_BOUNDS.min)
  .max(RELATIONSHIP_YEAR_BOUNDS.max)
  .nullable()
  .optional();
const relationshipRoleLabelSchema = z
  .string()
  .trim()
  .min(1)
  .max(RELATIONSHIP_LIMITS.roleLabelMaxLength)
  .transform((value) => value.normalize("NFC"))
  .nullable()
  .optional();

type RelationshipRefinementValue = {
  kind: (typeof RELATIONSHIP_KINDS)[number];
  subtype: (typeof RELATIONSHIP_SUBTYPES)[number];
  startedYear?: number | null;
  endedYear?: number | null;
};

function refineRelationshipFields(
  value: RelationshipRefinementValue,
  context: z.RefinementCtx,
): void {
  const allowed = RELATIONSHIP_SUBTYPES_BY_KIND[value.kind] as readonly string[];
  if (!allowed.includes(value.subtype)) {
    context.addIssue({
      code: "custom",
      path: ["subtype"],
      message: "Subtype does not match relationship kind",
    });
  }
  if (
    value.kind === "parent_child" &&
    ((value.startedYear !== undefined && value.startedYear !== null) ||
      (value.endedYear !== undefined && value.endedYear !== null))
  ) {
    context.addIssue({
      code: "custom",
      path: ["startedYear"],
      message: "Years are only allowed for partner relationships",
    });
  }
  if (
    value.kind === "partner" &&
    typeof value.startedYear === "number" &&
    typeof value.endedYear === "number" &&
    value.endedYear < value.startedYear
  ) {
    context.addIssue({
      code: "custom",
      path: ["endedYear"],
      message: "endedYear must not be before startedYear",
    });
  }
}

export const createRelationshipInputSchema = z
  .object({
    kind: z.enum(RELATIONSHIP_KINDS),
    fromMemberId: z.string().uuid(),
    toMemberId: z.string().uuid(),
    subtype: relationshipSubtypeSchema,
    roleLabel: relationshipRoleLabelSchema,
    startedYear: relationshipYearSchema,
    endedYear: relationshipYearSchema,
    confirmWarnings: z.boolean().optional(),
    expectedTreeRevision: z.number().int().positive(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.fromMemberId === value.toMemberId) {
      context.addIssue({
        code: "custom",
        path: ["toMemberId"],
        message: "A member cannot be linked to themselves",
      });
    }
    refineRelationshipFields(value, context);
  });

export const updateRelationshipInputSchema = z
  .object({
    subtype: relationshipSubtypeSchema.optional(),
    roleLabel: relationshipRoleLabelSchema,
    startedYear: relationshipYearSchema,
    endedYear: relationshipYearSchema,
    confirmWarnings: z.boolean().optional(),
    expectedTreeRevision: z.number().int().positive(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasField =
      value.subtype !== undefined ||
      value.roleLabel !== undefined ||
      value.startedYear !== undefined ||
      value.endedYear !== undefined;
    if (!hasField) {
      context.addIssue({
        code: "custom",
        path: ["body"],
        message: "At least one relationship field is required",
      });
    }
  });

export const deleteRelationshipInputSchema = z
  .object({
    expectedTreeRevision: z.number().int().positive(),
  })
  .strict();

export const restoreRelationshipInputSchema = z
  .object({
    expectedTreeRevision: z.number().int().positive(),
    confirmWarnings: z.boolean().optional(),
  })
  .strict();

export const setSiblingOrderInputSchema = z
  .object({
    orderedChildMemberIds: z
      .array(z.string().uuid())
      .min(1)
      .max(TREE_LIMITS.siblingOrderMaxChildren)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Duplicate child ids are not allowed",
      }),
    expectedTreeRevision: z.number().int().positive(),
  })
  .strict();

export const setTreeRootInputSchema = z
  .object({
    memberIds: z
      .array(z.string().uuid())
      .min(TREE_LIMITS.rootMemberMin)
      .max(TREE_LIMITS.rootMemberMax)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Duplicate member ids are not allowed",
      }),
    expectedTreeRevision: z.number().int().positive(),
  })
  .strict();

export type CreateRelationshipInput = z.infer<typeof createRelationshipInputSchema>;
export type UpdateRelationshipInput = z.infer<typeof updateRelationshipInputSchema>;
export type DeleteRelationshipInput = z.infer<typeof deleteRelationshipInputSchema>;
export type RestoreRelationshipInput = z.infer<typeof restoreRelationshipInputSchema>;
export type SetSiblingOrderInput = z.infer<typeof setSiblingOrderInputSchema>;
export type SetTreeRootInput = z.infer<typeof setTreeRootInputSchema>;
export type { RelationshipKind, RelationshipSubtype } from "@/domain/constants/relationships";
