import { z } from "zod";
import {
  EVENT_DATE_PRECISIONS,
  MEMORY_AUDIENCE_TYPES,
  MEMORY_CATEGORIES,
  MEMORY_EVENT_YEAR_BOUNDS,
  MEMORY_FORMATS,
  MEMORY_LIMITS,
  MEMORY_LIST_PAGE,
  MEMORY_STATUSES,
  MEMORY_THEMES,
  type EventDatePrecision,
} from "@/domain/constants/memories";
import { mediaDeclaredMimeTypeSchema, mediaSourceMetadataSchema } from "@/domain/schemas/media";

function normalizePlainText(value: string): string {
  return value.normalize("NFC");
}

function nullableTrimmedText(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1)
    .max(maxLength)
    .transform(normalizePlainText)
    .nullable()
    .optional();
}

function isValidEventDay(year: number, month: number, day: number): boolean {
  const gregorianYear = year - 543;
  const isLeap =
    (gregorianYear % 4 === 0 && gregorianYear % 100 !== 0) || gregorianYear % 400 === 0;
  const daysInMonth = [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= (daysInMonth[month - 1] ?? 0);
}

const eventYearSchema = z
  .number()
  .int()
  .min(MEMORY_EVENT_YEAR_BOUNDS.min)
  .max(MEMORY_EVENT_YEAR_BOUNDS.max);
const eventMonthSchema = z.number().int().min(1).max(12);
const eventDaySchema = z
  .number()
  .int()
  .min(1)
  .max(31)
  .refine((value) => Number.isFinite(value), { message: "Invalid event day" });

const unknownEventDateSchema = z.object({ precision: z.literal("unknown") }).strict();
const yearEventDateSchema = z
  .object({ precision: z.literal("year"), year: eventYearSchema })
  .strict();
const monthEventDateSchema = z
  .object({
    precision: z.literal("month"),
    year: eventYearSchema,
    month: eventMonthSchema,
  })
  .strict();
const dayEventDateSchema = z
  .object({
    precision: z.literal("day"),
    year: eventYearSchema,
    month: eventMonthSchema,
    day: eventDaySchema,
  })
  .strict()
  .superRefine((value, context) => {
    if (!isValidEventDay(value.year, value.month, value.day)) {
      context.addIssue({
        code: "custom",
        path: ["day"],
        message: "Event day is not valid for the given month",
      });
    }
  });

export const memoryEventDateSchema = z.union([
  unknownEventDateSchema,
  yearEventDateSchema,
  monthEventDateSchema,
  dayEventDateSchema,
]);

export const memoryAudienceSchema = z.union([
  z.literal("family"),
  z
    .object({
      type: z.literal("group"),
      groupId: z.string().uuid(),
    })
    .strict(),
]);

export const memoryCategorySchema = z.enum(MEMORY_CATEGORIES);
export const memoryThemeSchema = z.enum(MEMORY_THEMES);
export const memoryFormatSchema = z.enum(MEMORY_FORMATS);
export const memoryAudienceTypeSchema = z.enum(MEMORY_AUDIENCE_TYPES);
export const memoryEventDatePrecisionSchema = z.enum(EVENT_DATE_PRECISIONS);

const memoryTitleSchema = nullableTrimmedText(MEMORY_LIMITS.titleMaxLength);
const memoryDescriptionSchema = nullableTrimmedText(MEMORY_LIMITS.descriptionMaxLength);
const memoryCoverMediaIdSchema = z.string().uuid().nullable().optional();
const memoryTagMemberIdsSchema = z
  .array(z.string().uuid())
  .max(MEMORY_LIMITS.tagMembersMax)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Duplicate member tags are not allowed",
  })
  .optional();

export const createMemoryInputSchema = z
  .object({
    title: memoryTitleSchema,
    description: memoryDescriptionSchema,
    eventDate: memoryEventDateSchema.nullable().optional(),
    category: memoryCategorySchema.optional(),
    theme: memoryThemeSchema.optional(),
    format: memoryFormatSchema.optional(),
    audience: memoryAudienceSchema.optional(),
    coverMediaId: memoryCoverMediaIdSchema,
  })
  .strict();

export const updateMemoryDraftInputSchema = z
  .object({
    title: memoryTitleSchema,
    description: memoryDescriptionSchema,
    eventDate: memoryEventDateSchema.nullable().optional(),
    category: memoryCategorySchema.optional(),
    theme: memoryThemeSchema.optional(),
    format: memoryFormatSchema.optional(),
    audience: memoryAudienceSchema.optional(),
    coverMediaId: memoryCoverMediaIdSchema,
    tagMemberIds: memoryTagMemberIdsSchema,
    expectedDraftRevision: z.number().int().positive(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasDraftField =
      value.title !== undefined ||
      value.description !== undefined ||
      value.eventDate !== undefined ||
      value.category !== undefined ||
      value.theme !== undefined ||
      value.format !== undefined ||
      value.audience !== undefined ||
      value.coverMediaId !== undefined ||
      value.tagMemberIds !== undefined;
    if (!hasDraftField) {
      context.addIssue({
        code: "custom",
        path: ["body"],
        message: "At least one draft field is required",
      });
    }
  });

export const selfUntagMemoryInputSchema = z
  .object({
    memberId: z.string().uuid(),
    expectedDraftRevision: z.number().int().positive().optional(),
  })
  .strict();

export const grantMemoryTagConsentInputSchema = z
  .object({
    memberId: z.string().uuid(),
  })
  .strict();

export type MemoryEventDateInput = z.infer<typeof memoryEventDateSchema>;
export type MemoryAudienceInput = z.infer<typeof memoryAudienceSchema>;
export type CreateMemoryInput = z.infer<typeof createMemoryInputSchema>;
export type UpdateMemoryDraftInput = z.infer<typeof updateMemoryDraftInputSchema>;

export type MemoryEventDateView =
  | { precision: "unknown" }
  | { precision: "year"; year: number }
  | { precision: "month"; year: number; month: number }
  | { precision: "day"; year: number; month: number; day: number };

export type MemoryAudienceView = "family" | { type: "group"; groupId: string };

export type MemorySceneView = {
  sceneId: string;
  position: number;
  mediaId: string;
  mediaType: "image" | "video";
  text: string | null;
};

export type MemoryView = {
  memoryId: string;
  familyId: string;
  creatorUserId: string;
  title: string | null;
  description: string | null;
  eventDate: MemoryEventDateView;
  category: (typeof MEMORY_CATEGORIES)[number];
  theme: (typeof MEMORY_THEMES)[number];
  format: (typeof MEMORY_FORMATS)[number];
  audience: MemoryAudienceView;
  coverMediaId: string | null;
  status: (typeof MEMORY_STATUSES)[number];
  draftRevision: number;
  publishedRevision: number | null;
  statusRevision: number;
  tagMemberIds: string[];
  scenes: MemorySceneView[];
  createdAt: string;
  updatedAt: string;
};

const memorySceneTextSchema = nullableTrimmedText(MEMORY_LIMITS.sceneTextMaxLength);
const memoryScenePositionSchema = z.number().int().min(0).max(MEMORY_LIMITS.scenesMax);

export const addMemorySceneInputSchema = z
  .object({
    mediaId: z.string().uuid().optional(),
    uploadId: z.string().uuid().optional(),
    text: memorySceneTextSchema,
    position: memoryScenePositionSchema.optional(),
    expectedDraftRevision: z.number().int().positive(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasMedia = value.mediaId !== undefined;
    const hasUpload = value.uploadId !== undefined;
    if (hasMedia === hasUpload) {
      context.addIssue({
        code: "custom",
        path: ["mediaId"],
        message: "Provide exactly one of mediaId or uploadId",
      });
    }
  });

export const updateMemorySceneInputSchema = z
  .object({
    mediaId: z.string().uuid().optional(),
    text: memorySceneTextSchema,
    position: memoryScenePositionSchema.optional(),
    expectedDraftRevision: z.number().int().positive(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasSceneField =
      value.mediaId !== undefined || value.text !== undefined || value.position !== undefined;
    if (!hasSceneField) {
      context.addIssue({
        code: "custom",
        path: ["body"],
        message: "At least one scene field is required",
      });
    }
  });

export const deleteMemorySceneInputSchema = z
  .object({
    expectedDraftRevision: z.number().int().positive(),
  })
  .strict();

export const reorderMemoryScenesInputSchema = z
  .object({
    orderedSceneIds: z
      .array(z.string().uuid())
      .min(1)
      .max(MEMORY_LIMITS.scenesMax)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Duplicate scene ids are not allowed",
      }),
    expectedDraftRevision: z.number().int().positive(),
  })
  .strict();

export const memoryDraftMediaUploadInputSchema = z
  .object({
    purpose: z.enum(["memory_cover", "memory_scene_image", "memory_scene_video"]),
    declaredByteSize: z.number().int().positive().optional(),
    declaredMimeType: mediaDeclaredMimeTypeSchema.optional(),
    consentAttestation: z.boolean().optional(),
    aiGenerated: z.boolean().optional(),
    sourceMetadata: mediaSourceMetadataSchema.optional(),
  })
  .strict();

export const publishMemoryInputSchema = z
  .object({
    expectedDraftRevision: z.number().int().positive(),
    confirmExpandAudience: z.boolean().optional(),
  })
  .strict();

export const memoryLifecycleInputSchema = z
  .object({
    expectedStatusRevision: z.number().int().positive(),
  })
  .strict();

export const deleteMemoryInputSchema = z
  .object({
    confirmPermanent: z.literal(true),
    expectedStatusRevision: z.number().int().positive(),
  })
  .strict();

export const listMemoriesQuerySchema = z
  .object({
    cursor: z.string().min(1).max(2048).optional(),
    limit: z.coerce.number().int().min(1).max(MEMORY_LIST_PAGE.maxLimit).optional(),
    status: z.enum(["published", "archived"]).optional(),
  })
  .strict();

export type PublishMemoryInput = z.infer<typeof publishMemoryInputSchema>;
export type MemoryLifecycleInput = z.infer<typeof memoryLifecycleInputSchema>;
export type DeleteMemoryInput = z.infer<typeof deleteMemoryInputSchema>;
export type ListMemoriesQuery = z.infer<typeof listMemoriesQuerySchema>;

export type MemoryMediaAvailabilityReason = "not_ready" | "hidden" | "consent_hold";

export type MemoryMediaProjectionView = {
  mediaId: string | null;
  placeholder: boolean;
  reason: MemoryMediaAvailabilityReason | null;
};

export type MemoryPublishedSceneView = {
  sceneId: string;
  position: number;
  mediaType: "image" | "video" | null;
  text: string | null;
  media: MemoryMediaProjectionView;
};

export type MemoryPublishedEditionView = {
  memoryId: string;
  familyId: string;
  creatorUserId: string;
  title: string;
  description: string | null;
  eventDate: MemoryEventDateView;
  category: (typeof MEMORY_CATEGORIES)[number];
  theme: (typeof MEMORY_THEMES)[number];
  format: (typeof MEMORY_FORMATS)[number];
  audience: MemoryAudienceView;
  coverMedia: MemoryMediaProjectionView | null;
  tagMemberIds: string[];
  scenes: MemoryPublishedSceneView[];
  status: "published" | "archived";
  publishedRevision: number;
  statusRevision: number;
  archived: boolean;
  publishedAt: string;
  updatedAt: string;
};

export type MemoryLikeInfoView = {
  count: number;
  likedByViewer: boolean;
};

export type MemoryLikerView = {
  userId: string;
  username: string;
};

export type MemoryLikeStateView = MemoryLikeInfoView & {
  memoryId: string;
  likedBy: MemoryLikerView[];
};

export type MemoryDetailView = {
  memoryId: string;
  familyId: string;
  creatorUserId: string;
  status: (typeof MEMORY_STATUSES)[number];
  draftRevision: number;
  publishedRevision: number | null;
  statusRevision: number;
  draft: MemoryView | null;
  published: MemoryPublishedEditionView | null;
  likes: MemoryLikeStateView | null;
};

export type MemoryListSummaryView = {
  memoryId: string;
  creatorUserId: string;
  title: string;
  description: string | null;
  eventDate: MemoryEventDateView;
  category: (typeof MEMORY_CATEGORIES)[number];
  theme: (typeof MEMORY_THEMES)[number];
  format: (typeof MEMORY_FORMATS)[number];
  audience: MemoryAudienceView;
  coverMedia: MemoryMediaProjectionView | null;
  sceneCount: number;
  tagMemberIds: string[];
  likeInfo: MemoryLikeInfoView;
  status: "published" | "archived";
  publishedRevision: number;
  statusRevision: number;
  archived: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type MemoryListPageData = {
  items: MemoryListSummaryView[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
};

export type SelfUntagMemoryInput = z.infer<typeof selfUntagMemoryInputSchema>;
export type GrantMemoryTagConsentInput = z.infer<typeof grantMemoryTagConsentInputSchema>;
export type MemoryTagConsentView = {
  memoryId: string;
  memberId: string;
  reconsentedAt: string;
  reconsentedByUserId: string;
};

export type AddMemorySceneInput = z.infer<typeof addMemorySceneInputSchema>;
export type UpdateMemorySceneInput = z.infer<typeof updateMemorySceneInputSchema>;
export type DeleteMemorySceneInput = z.infer<typeof deleteMemorySceneInputSchema>;
export type ReorderMemoryScenesInput = z.infer<typeof reorderMemoryScenesInputSchema>;
export type MemoryDraftMediaUploadInput = z.infer<typeof memoryDraftMediaUploadInputSchema>;

export function normalizeMemoryEventDate(input: MemoryEventDateInput | null | undefined): {
  eventPrecision: EventDatePrecision;
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
} {
  if (!input || input.precision === "unknown") {
    return { eventPrecision: "unknown", eventYear: null, eventMonth: null, eventDay: null };
  }
  if (input.precision === "year") {
    return { eventPrecision: "year", eventYear: input.year, eventMonth: null, eventDay: null };
  }
  if (input.precision === "month") {
    return {
      eventPrecision: "month",
      eventYear: input.year,
      eventMonth: input.month,
      eventDay: null,
    };
  }
  return {
    eventPrecision: "day",
    eventYear: input.year,
    eventMonth: input.month,
    eventDay: input.day,
  };
}

export function toMemoryEventDateView(row: {
  eventPrecision: EventDatePrecision;
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
}): MemoryEventDateView {
  if (row.eventPrecision === "year" && row.eventYear !== null) {
    return { precision: "year", year: row.eventYear };
  }
  if (row.eventPrecision === "month" && row.eventYear !== null && row.eventMonth !== null) {
    return { precision: "month", year: row.eventYear, month: row.eventMonth };
  }
  if (
    row.eventPrecision === "day" &&
    row.eventYear !== null &&
    row.eventMonth !== null &&
    row.eventDay !== null
  ) {
    return {
      precision: "day",
      year: row.eventYear,
      month: row.eventMonth,
      day: row.eventDay,
    };
  }
  return { precision: "unknown" };
}

export function normalizeMemoryAudience(audience: MemoryAudienceInput): {
  audienceType: "family" | "group";
  audienceGroupId: string | null;
} {
  if (audience === "family") return { audienceType: "family", audienceGroupId: null };
  return { audienceType: "group", audienceGroupId: audience.groupId };
}

export function toMemoryAudienceView(row: {
  audienceType: "family" | "group";
  audienceGroupId: string | null;
}): MemoryAudienceView {
  if (row.audienceType === "group" && row.audienceGroupId) {
    return { type: "group", groupId: row.audienceGroupId };
  }
  return "family";
}
