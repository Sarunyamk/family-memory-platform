import { z } from "zod";
import {
  MEDIA_ACCESS_VARIANTS,
  MEDIA_LIMITS,
  MEDIA_PURPOSES,
  MEDIA_UPLOAD_CONTEXT_TYPES,
  isPurposeAllowedForContext,
  type MediaAccessVariant,
  type MediaPurpose,
  type MediaUploadContextType,
} from "@/domain/constants/media";

const nullableTrimmedText = (maxLength: number) =>
  z.string().trim().min(1).max(maxLength).nullable().optional();

export const mediaDeclaredMimeTypeSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z0-9!#$&^_.+-]+\/[A-Za-z0-9!#$&^_.+-]+$/, {
    message: "Invalid MIME type",
  });

const sourceMetadataFields = {
  name: nullableTrimmedText(MEDIA_LIMITS.sourceMetadataNameMaxLength),
  // Wire format/precision for source photo date is still open; store the
  // trimmed value verbatim and never derive Event Date or sorting from it.
  photoDate: nullableTrimmedText(MEDIA_LIMITS.sourcePhotoDateMaxLength),
  tagMemberIds: z
    .array(z.string().uuid())
    .max(MEDIA_LIMITS.sourceTagMemberIdsMax)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Duplicate member tags are not allowed",
    })
    .nullable()
    .optional(),
};

export const mediaSourceMetadataSchema = z.object(sourceMetadataFields).strict();

export const initiateMediaUploadInputSchema = z
  .object({
    contextType: z.enum(MEDIA_UPLOAD_CONTEXT_TYPES),
    contextId: z.string().uuid(),
    purpose: z.enum(MEDIA_PURPOSES),
    declaredByteSize: z.number().int().positive().optional(),
    declaredMimeType: mediaDeclaredMimeTypeSchema.optional(),
    consentAttestation: z.boolean().optional(),
    aiGenerated: z.boolean().optional(),
    sourceMetadata: mediaSourceMetadataSchema.optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (!isPurposeAllowedForContext(value.contextType, value.purpose)) {
      context.addIssue({
        code: "custom",
        path: ["purpose"],
        message: "Purpose does not match upload context",
      });
    }
  });

export const mediaAccessInputSchema = z
  .object({
    variant: z.enum(MEDIA_ACCESS_VARIANTS),
  })
  .strict();

export const mediaDuplicateChoiceInputSchema = z.discriminatedUnion("choice", [
  z
    .object({
      choice: z.literal("use_existing"),
      existingMediaId: z.string().uuid(),
    })
    .strict(),
  z
    .object({
      choice: z.literal("upload_new"),
    })
    .strict(),
]);

export const listMediaLibraryQuerySchema = z
  .object({
    query: z.string().trim().min(1).max(120).optional(),
    status: z.enum(["visible", "hidden"]).optional(),
    cursor: z.string().min(1).max(1024).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  })
  .strict();

export const updateMediaSourceMetadataInputSchema = z
  .object({
    ...sourceMetadataFields,
    expectedMediaRevision: z.number().int().positive(),
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined || value.photoDate !== undefined || value.tagMemberIds !== undefined,
    { message: "Provide at least one source metadata field", path: ["name"] },
  );

export const mediaVisibilityImpactInputSchema = z
  .object({
    confirmImpact: z.literal(true),
    expectedMediaRevision: z.number().int().positive(),
  })
  .strict();

export type MediaSourceMetadata = z.infer<typeof mediaSourceMetadataSchema>;
export type MediaSourceMetadataInput = z.infer<typeof mediaSourceMetadataSchema>;
export type InitiateMediaUploadInput = z.infer<typeof initiateMediaUploadInputSchema>;
export type MediaAccessInput = z.infer<typeof mediaAccessInputSchema>;
export type MediaDuplicateChoiceInput = z.infer<typeof mediaDuplicateChoiceInputSchema>;
export type ListMediaLibraryQuery = z.infer<typeof listMediaLibraryQuerySchema>;
export type UpdateMediaSourceMetadataInput = z.infer<typeof updateMediaSourceMetadataInputSchema>;
export type MediaVisibilityImpactInput = z.infer<typeof mediaVisibilityImpactInputSchema>;
export type { MediaAccessVariant, MediaPurpose, MediaUploadContextType };
