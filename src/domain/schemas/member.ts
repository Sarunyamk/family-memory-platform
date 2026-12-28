import { z } from "zod";
import {
  MEMBER_GENERATION_LIMITS,
  MEMBER_IMAGE_KINDS,
  MEMBER_LIFE_STATUSES,
  MEMBER_PROFILE_LIMITS,
  MEMBER_YEAR_BOUNDS,
} from "@/domain/constants/members";
import { isValidBirthDay } from "@/domain/members/birth-date";
import {
  isValidLifeBookColorInput,
  normalizeLifeBookColor,
} from "@/domain/members/life-book-color";
import { mediaDeclaredMimeTypeSchema, mediaSourceMetadataSchema } from "@/domain/schemas/media";

function normalizePlainText(value: string): string {
  return value.normalize("NFC");
}

function profileTextSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .transform(normalizePlainText)
    .nullable()
    .optional();
}

export const memberNicknameSchema = z
  .string()
  .trim()
  .min(1)
  .max(MEMBER_PROFILE_LIMITS.nicknameMaxLength)
  .transform(normalizePlainText);

export const memberAliasSchema = profileTextSchema(MEMBER_PROFILE_LIMITS.aliasMaxLength);
export const memberOccupationSchema = profileTextSchema(MEMBER_PROFILE_LIMITS.occupationMaxLength);
export const memberHobbiesSchema = profileTextSchema(MEMBER_PROFILE_LIMITS.hobbiesMaxLength);
export const memberCatchphraseSchema = profileTextSchema(
  MEMBER_PROFILE_LIMITS.catchphraseMaxLength,
);
export const memberLikesSchema = profileTextSchema(MEMBER_PROFILE_LIMITS.likesMaxLength);
export const memberDislikesSchema = profileTextSchema(MEMBER_PROFILE_LIMITS.dislikesMaxLength);
export const memberBioSchema = profileTextSchema(MEMBER_PROFILE_LIMITS.bioMaxLength);

export const memberYearSchema = z
  .number()
  .int()
  .min(MEMBER_YEAR_BOUNDS.min)
  .max(MEMBER_YEAR_BOUNDS.max);

export const memberBirthMonthSchema = z.number().int().min(1).max(12);
export const memberBirthDaySchema = z.number().int().min(1).max(31);
export const memberLifeStatusSchema = z.enum(MEMBER_LIFE_STATUSES);
export const memberImageKindSchema = z.enum(MEMBER_IMAGE_KINDS);
export const memberLifeBookColorSchema = z
  .string()
  .trim()
  .refine(isValidLifeBookColorInput, {
    message: "lifeBookColor must be a hex color in #RRGGBB format",
  })
  .transform((value) => normalizeLifeBookColor(value))
  .nullable()
  .optional();

function refineDeathYearAfterBirth(
  value: { birthYear?: number | null; deathYear?: number | null },
  context: z.RefinementCtx,
): void {
  if (
    typeof value.birthYear === "number" &&
    typeof value.deathYear === "number" &&
    value.deathYear < value.birthYear
  ) {
    context.addIssue({
      code: "custom",
      path: ["deathYear"],
      message: "deathYear must not be before birthYear",
    });
  }
}

export const createMemberInputSchema = z
  .object({
    nickname: memberNicknameSchema,
    alias: memberAliasSchema,
    birthYear: memberYearSchema.nullable().optional(),
    birthYearUnknown: z.literal(true).optional(),
    birthMonth: memberBirthMonthSchema.nullable().optional(),
    birthDay: memberBirthDaySchema.nullable().optional(),
    deathYear: memberYearSchema.nullable().optional(),
    lifeStatus: memberLifeStatusSchema.optional(),
    lifeBookColor: memberLifeBookColorSchema,
    occupation: memberOccupationSchema,
    hobbies: memberHobbiesSchema,
    catchphrase: memberCatchphraseSchema,
    likes: memberLikesSchema,
    dislikes: memberDislikesSchema,
    bio: memberBioSchema,
    portraitMediaId: z.string().uuid().nullable().optional(),
    cardImageMediaId: z.string().uuid().nullable().optional(),
    confirmDuplicateNickname: z.boolean().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasYear = typeof value.birthYear === "number";
    const explicitUnknown = value.birthYearUnknown === true;
    if (hasYear === explicitUnknown) {
      context.addIssue({
        code: "custom",
        path: ["birthYear"],
        message: "Provide either birthYear or birthYearUnknown: true",
      });
    }
    if (explicitUnknown) {
      if (value.birthMonth !== undefined && value.birthMonth !== null) {
        context.addIssue({
          code: "custom",
          path: ["birthMonth"],
          message: "birthMonth cannot be provided when birthYearUnknown is true",
        });
      }
      if (value.birthDay !== undefined && value.birthDay !== null) {
        context.addIssue({
          code: "custom",
          path: ["birthDay"],
          message: "birthDay cannot be provided when birthYearUnknown is true",
        });
      }
    } else if (hasYear) {
      if (typeof value.birthMonth !== "number") {
        context.addIssue({
          code: "custom",
          path: ["birthMonth"],
          message: "birthMonth is required when birthYear is known",
        });
      } else if (
        typeof value.birthDay === "number" &&
        !isValidBirthDay(value.birthYear as number, value.birthMonth, value.birthDay)
      ) {
        context.addIssue({
          code: "custom",
          path: ["birthDay"],
          message: "birthDay is invalid for the given birth month/year",
        });
      }
    }
    refineDeathYearAfterBirth(value, context);
  });

export const updateMemberProfileInputSchema = z
  .object({
    nickname: memberNicknameSchema.optional(),
    alias: memberAliasSchema,
    birthYear: memberYearSchema.nullable().optional(),
    birthYearUnknown: z.boolean().optional(),
    birthMonth: memberBirthMonthSchema.nullable().optional(),
    birthDay: memberBirthDaySchema.nullable().optional(),
    deathYear: memberYearSchema.nullable().optional(),
    lifeStatus: memberLifeStatusSchema.optional(),
    lifeBookColor: memberLifeBookColorSchema,
    occupation: memberOccupationSchema,
    hobbies: memberHobbiesSchema,
    catchphrase: memberCatchphraseSchema,
    likes: memberLikesSchema,
    dislikes: memberDislikesSchema,
    bio: memberBioSchema,
    expectedProfileRevision: z.number().int().positive(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasProfileField =
      value.nickname !== undefined ||
      value.alias !== undefined ||
      value.birthYear !== undefined ||
      value.birthYearUnknown !== undefined ||
      value.birthMonth !== undefined ||
      value.birthDay !== undefined ||
      value.deathYear !== undefined ||
      value.lifeStatus !== undefined ||
      value.lifeBookColor !== undefined ||
      value.occupation !== undefined ||
      value.hobbies !== undefined ||
      value.catchphrase !== undefined ||
      value.likes !== undefined ||
      value.dislikes !== undefined ||
      value.bio !== undefined;
    if (!hasProfileField) {
      context.addIssue({
        code: "custom",
        path: ["body"],
        message: "At least one profile field is required",
      });
    }
    if (
      value.birthYear !== undefined &&
      value.birthYear !== null &&
      value.birthYearUnknown === true
    ) {
      context.addIssue({
        code: "custom",
        path: ["birthYearUnknown"],
        message: "birthYearUnknown cannot be combined with a known birthYear",
      });
    }
    if (value.birthYearUnknown === true) {
      if (typeof value.birthMonth === "number") {
        context.addIssue({
          code: "custom",
          path: ["birthMonth"],
          message: "birthMonth cannot be combined with birthYearUnknown",
        });
      }
      if (typeof value.birthDay === "number") {
        context.addIssue({
          code: "custom",
          path: ["birthDay"],
          message: "birthDay cannot be combined with birthYearUnknown",
        });
      }
    }
    if (
      typeof value.birthYear === "number" &&
      typeof value.birthMonth === "number" &&
      typeof value.birthDay === "number" &&
      !isValidBirthDay(value.birthYear, value.birthMonth, value.birthDay)
    ) {
      context.addIssue({
        code: "custom",
        path: ["birthDay"],
        message: "birthDay is invalid for the given birth month/year",
      });
    }
    refineDeathYearAfterBirth(value, context);
  });

export const setMemberImageInputSchema = z
  .object({
    mediaId: z.string().uuid(),
    expectedProfileRevision: z.number().int().positive(),
  })
  .strict();

export const clearMemberImageInputSchema = z
  .object({
    expectedProfileRevision: z.number().int().positive(),
  })
  .strict();

export const addProfileHelperInputSchema = z
  .object({
    userId: z.string().uuid(),
    expectedCustodyRevision: z.number().int().positive(),
  })
  .strict();

export const removeProfileHelperInputSchema = z
  .object({
    expectedCustodyRevision: z.number().int().positive().optional(),
  })
  .strict();

export const confirmProfileHelpersInputSchema = z
  .object({
    activeHelperUserIds: z
      .array(z.string().uuid())
      .max(MEMBER_PROFILE_LIMITS.helperConfirmMax)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Duplicate helper ids are not allowed",
      }),
    expectedCustodyRevision: z.number().int().positive(),
  })
  .strict();

export const setCustodianInputSchema = z
  .object({
    userId: z.string().uuid(),
    expectedCustodyRevision: z.number().int().positive(),
  })
  .strict();

export const deleteMemberInputSchema = z
  .object({
    confirm: z.literal(true),
    expectedTreeRevision: z.number().int().positive(),
  })
  .strict();

export const restoreMemberInputSchema = z
  .object({
    expectedTreeRevision: z.number().int().positive(),
  })
  .strict();

export const setGenerationModeInputSchema = z.discriminatedUnion("mode", [
  z
    .object({
      mode: z.literal("computed"),
      expectedTreeRevision: z.number().int().positive(),
    })
    .strict(),
  z
    .object({
      mode: z.literal("override"),
      overrideValue: z
        .number()
        .int()
        .min(MEMBER_GENERATION_LIMITS.minOverride)
        .max(MEMBER_GENERATION_LIMITS.maxOverride),
      expectedTreeRevision: z.number().int().positive(),
      confirmConflict: z.boolean().optional(),
    })
    .strict(),
]);

export const listMembersQuerySchema = z
  .object({
    query: z.string().trim().min(1).max(120).optional(),
    generation: z.coerce.number().int().min(1).max(1_000_000).optional(),
    lifeStatus: memberLifeStatusSchema.optional(),
    cursor: z.string().min(1).max(1024).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const lifeBookQuerySchema = z
  .object({
    cursor: z.string().min(1).max(2048).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const memberMediaUploadInputSchema = z
  .object({
    purpose: z.enum(["profile_portrait", "profile_card_image"]),
    declaredByteSize: z.number().int().positive().optional(),
    declaredMimeType: mediaDeclaredMimeTypeSchema.optional(),
    consentAttestation: z.boolean().optional(),
    aiGenerated: z.boolean().optional(),
    sourceMetadata: mediaSourceMetadataSchema.optional(),
  })
  .strict();

export type CreateMemberInput = z.infer<typeof createMemberInputSchema>;
export type UpdateMemberProfileInput = z.infer<typeof updateMemberProfileInputSchema>;
export type SetMemberImageInput = z.infer<typeof setMemberImageInputSchema>;
export type ClearMemberImageInput = z.infer<typeof clearMemberImageInputSchema>;
export type AddProfileHelperInput = z.infer<typeof addProfileHelperInputSchema>;
export type RemoveProfileHelperInput = z.infer<typeof removeProfileHelperInputSchema>;
export type ConfirmProfileHelpersInput = z.infer<typeof confirmProfileHelpersInputSchema>;
export type SetCustodianInput = z.infer<typeof setCustodianInputSchema>;
export type DeleteMemberInput = z.infer<typeof deleteMemberInputSchema>;
export type RestoreMemberInput = z.infer<typeof restoreMemberInputSchema>;
export type SetGenerationModeInput = z.infer<typeof setGenerationModeInputSchema>;
export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>;
export type LifeBookQuery = z.infer<typeof lifeBookQuerySchema>;
export type MemberMediaUploadInput = z.infer<typeof memberMediaUploadInputSchema>;
