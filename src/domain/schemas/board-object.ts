import { z } from "zod";
import {
  BOARD_OBJECT_LIMITS,
  BOARD_OBJECT_TYPES,
  BOARD_REACTION_VALUES,
  BOARD_STICKER_ASSET_IDS,
  type BoardObjectType,
  type BoardReactionValue,
} from "@/domain/constants/board-objects";
import { mediaDeclaredMimeTypeSchema, mediaSourceMetadataSchema } from "@/domain/schemas/media";

function normalizePlainText(value: string): string {
  return value.normalize("NFC");
}

const DISALLOWED_CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const boardObjectTextSchema = z
  .string()
  .trim()
  .min(1)
  .max(BOARD_OBJECT_LIMITS.textMaxLength)
  .transform(normalizePlainText)
  .refine((value) => !DISALLOWED_CONTROL_CHARACTERS.test(value), {
    message: "Control characters are not allowed",
  });

const boardObjectColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/)
  .transform((value) => value.toLowerCase());

const boardObjectFontSizeSchema = z
  .number()
  .int()
  .min(BOARD_OBJECT_LIMITS.fontSizeMin)
  .max(BOARD_OBJECT_LIMITS.fontSizeMax);

const coordinateSchema = z
  .number()
  .finite()
  .min(BOARD_OBJECT_LIMITS.coordinateMin)
  .max(BOARD_OBJECT_LIMITS.coordinateMax);

const objectSizeSchema = z
  .number()
  .finite()
  .min(BOARD_OBJECT_LIMITS.minSize)
  .max(BOARD_OBJECT_LIMITS.maxSize);

const rotationSchema = z
  .number()
  .finite()
  .min(BOARD_OBJECT_LIMITS.rotationMin)
  .max(BOARD_OBJECT_LIMITS.rotationMax);

const layerSchema = z
  .number()
  .int()
  .min(BOARD_OBJECT_LIMITS.layerMin)
  .max(BOARD_OBJECT_LIMITS.layerMax);

const cropNumberSchema = z.number().finite().min(0).max(1);

export const boardObjectCropSchema = z
  .object({
    x: cropNumberSchema,
    y: cropNumberSchema,
    width: z.number().finite().min(BOARD_OBJECT_LIMITS.cropMinSize).max(1),
    height: z.number().finite().min(BOARD_OBJECT_LIMITS.cropMinSize).max(1),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.x + value.width > 1 + BOARD_OBJECT_LIMITS.cropEpsilon) {
      context.addIssue({
        code: "custom",
        path: ["width"],
        message: "Crop exceeds image width",
      });
    }
    if (value.y + value.height > 1 + BOARD_OBJECT_LIMITS.cropEpsilon) {
      context.addIssue({
        code: "custom",
        path: ["height"],
        message: "Crop exceeds image height",
      });
    }
  });

export const boardObjectTransformSchema = z
  .object({
    x: coordinateSchema,
    y: coordinateSchema,
    width: objectSizeSchema,
    height: objectSizeSchema,
    rotation: rotationSchema,
  })
  .strict();

export const boardObjectTransformPatchSchema = z
  .object({
    x: coordinateSchema.optional(),
    y: coordinateSchema.optional(),
    width: objectSizeSchema.optional(),
    height: objectSizeSchema.optional(),
    rotation: rotationSchema.optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasField =
      value.x !== undefined ||
      value.y !== undefined ||
      value.width !== undefined ||
      value.height !== undefined ||
      value.rotation !== undefined;
    if (!hasField) {
      context.addIssue({
        code: "custom",
        path: [],
        message: "At least one transform field is required",
      });
    }
  });

const imageCreatePayloadSchema = z
  .object({
    mediaId: z.string().uuid(),
    crop: boardObjectCropSchema.nullable().optional(),
  })
  .strict();

const textCreatePayloadSchema = z
  .object({
    text: boardObjectTextSchema,
    color: boardObjectColorSchema,
    fontSize: boardObjectFontSizeSchema,
  })
  .strict();

const stickyCreatePayloadSchema = z
  .object({
    text: boardObjectTextSchema,
    backgroundColor: boardObjectColorSchema,
    textColor: boardObjectColorSchema,
    fontSize: boardObjectFontSizeSchema,
  })
  .strict();

const memberTagCreatePayloadSchema = z
  .object({
    memberId: z.string().uuid(),
  })
  .strict();

const stickerCreatePayloadSchema = z
  .object({
    stickerAssetId: z.enum(BOARD_STICKER_ASSET_IDS),
  })
  .strict();

export const createBoardObjectInputSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("image"),
      transform: boardObjectTransformSchema,
      layer: layerSchema.optional(),
      payload: imageCreatePayloadSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("text"),
      transform: boardObjectTransformSchema,
      layer: layerSchema.optional(),
      payload: textCreatePayloadSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("sticky"),
      transform: boardObjectTransformSchema,
      layer: layerSchema.optional(),
      payload: stickyCreatePayloadSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("member_tag"),
      transform: boardObjectTransformSchema,
      layer: layerSchema.optional(),
      payload: memberTagCreatePayloadSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("sticker"),
      transform: boardObjectTransformSchema,
      layer: layerSchema.optional(),
      payload: stickerCreatePayloadSchema,
    })
    .strict(),
]);

export const imageBoardObjectPayloadUpdateSchema = z
  .object({
    crop: boardObjectCropSchema.nullable().optional(),
  })
  .strict()
  .refine((value) => value.crop !== undefined, {
    message: "At least one payload field is required",
    path: ["crop"],
  });

export const textBoardObjectPayloadUpdateSchema = z
  .object({
    text: boardObjectTextSchema.optional(),
    color: boardObjectColorSchema.optional(),
    fontSize: boardObjectFontSizeSchema.optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "At least one payload field is required",
    path: ["text"],
  });

export const stickyBoardObjectPayloadUpdateSchema = z
  .object({
    text: boardObjectTextSchema.optional(),
    backgroundColor: boardObjectColorSchema.optional(),
    textColor: boardObjectColorSchema.optional(),
    fontSize: boardObjectFontSizeSchema.optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "At least one payload field is required",
    path: ["text"],
  });

export const memberTagBoardObjectPayloadUpdateSchema = z
  .object({
    memberId: z.string().uuid().optional(),
  })
  .strict()
  .refine((value) => value.memberId !== undefined, {
    message: "At least one payload field is required",
    path: ["memberId"],
  });

export const stickerBoardObjectPayloadUpdateSchema = z
  .object({
    stickerAssetId: z.enum(BOARD_STICKER_ASSET_IDS).optional(),
  })
  .strict()
  .refine((value) => value.stickerAssetId !== undefined, {
    message: "At least one payload field is required",
    path: ["stickerAssetId"],
  });

export function boardObjectPayloadUpdateSchemaForType(type: BoardObjectType) {
  if (type === "image") return imageBoardObjectPayloadUpdateSchema;
  if (type === "text") return textBoardObjectPayloadUpdateSchema;
  if (type === "sticky") return stickyBoardObjectPayloadUpdateSchema;
  if (type === "member_tag") return memberTagBoardObjectPayloadUpdateSchema;
  return stickerBoardObjectPayloadUpdateSchema;
}

export const updateBoardObjectInputSchema = z
  .object({
    expectedObjectRevision: z.number().int().positive(),
    transform: boardObjectTransformPatchSchema.optional(),
    payload: z.record(z.string(), z.unknown()).optional(),
    locked: z.boolean().optional(),
    layer: layerSchema.optional(),
    editSessionId: z.string().uuid().optional(),
    clientInstanceId: z.string().uuid().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const hasTransform = value.transform !== undefined;
    const hasPayload = value.payload !== undefined;
    const hasLocked = value.locked !== undefined;
    const hasLayer = value.layer !== undefined;
    if (!hasTransform && !hasPayload && !hasLocked && !hasLayer) {
      context.addIssue({
        code: "custom",
        path: ["body"],
        message: "At least one object field is required",
      });
    }
    if (hasLocked && (hasTransform || hasPayload || hasLayer)) {
      context.addIssue({
        code: "custom",
        path: ["locked"],
        message: "Lock changes cannot be combined with other edits",
      });
    }
  });

export const deleteBoardObjectInputSchema = z
  .object({
    expectedObjectRevision: z.number().int().positive(),
    editSessionId: z.string().uuid().optional(),
    clientInstanceId: z.string().uuid().optional(),
  })
  .strict();

export const setBoardObjectLayerInputSchema = z
  .object({
    position: z.enum(["front", "back"]),
    expectedObjectRevision: z.number().int().positive(),
    editSessionId: z.string().uuid().optional(),
    clientInstanceId: z.string().uuid().optional(),
  })
  .strict();

export const replaceBoardObjectMediaInputSchema = z
  .object({
    mediaId: z.string().uuid(),
    expectedObjectRevision: z.number().int().positive(),
    editSessionId: z.string().uuid().optional(),
    clientInstanceId: z.string().uuid().optional(),
  })
  .strict();

export const boardObjectReactionInputSchema = z
  .object({
    reaction: z.enum(BOARD_REACTION_VALUES),
  })
  .strict();

export const boardMediaUploadInputSchema = z
  .object({
    purpose: z.literal("board_object_image"),
    declaredByteSize: z.number().int().positive().optional(),
    declaredMimeType: mediaDeclaredMimeTypeSchema.optional(),
    consentAttestation: z.boolean().optional(),
    aiGenerated: z.boolean().optional(),
    sourceMetadata: mediaSourceMetadataSchema.optional(),
  })
  .strict();

export type CreateBoardObjectInput = z.infer<typeof createBoardObjectInputSchema>;
export type UpdateBoardObjectInput = z.infer<typeof updateBoardObjectInputSchema>;
export type DeleteBoardObjectInput = z.infer<typeof deleteBoardObjectInputSchema>;
export type SetBoardObjectLayerInput = z.infer<typeof setBoardObjectLayerInputSchema>;
export type ReplaceBoardObjectMediaInput = z.infer<typeof replaceBoardObjectMediaInputSchema>;
export type BoardObjectReactionInput = z.infer<typeof boardObjectReactionInputSchema>;
export type BoardMediaUploadInput = z.infer<typeof boardMediaUploadInputSchema>;
export type BoardObjectCropInput = z.infer<typeof boardObjectCropSchema>;

export type BoardObjectTransform = z.infer<typeof boardObjectTransformSchema>;

export type BoardObjectCropView = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type BoardObjectPlaceholderReason = "hidden" | "consent_hold" | "not_ready";

export type BoardObjectImageSlotView = {
  mediaId: string | null;
  placeholder: boolean;
  reason: BoardObjectPlaceholderReason | null;
  width: number | null;
  height: number | null;
};

export type BoardImageObjectPayloadView = {
  media: BoardObjectImageSlotView;
  crop: BoardObjectCropView | null;
};

export type BoardTextObjectPayloadView = {
  text: string;
  color: string;
  fontSize: number;
};

export type BoardStickyObjectPayloadView = {
  text: string;
  backgroundColor: string;
  textColor: string;
  fontSize: number;
};

export type BoardMemberTagMemberView = {
  memberId: string | null;
  nickname: string | null;
  alias: string | null;
  image: BoardObjectImageSlotView | null;
  placeholder: boolean;
  reason: "deleted" | null;
};

export type BoardMemberTagPayloadView = {
  member: BoardMemberTagMemberView;
};

export type BoardStickerPayloadView = {
  stickerAssetId: string;
};

export type BoardObjectReactionPersonView = {
  userId: string;
  displayName: string;
};

export type BoardObjectReactionStateView = {
  objectId: string;
  viewerReaction: BoardReactionValue | null;
  likeCount: number;
  dislikeCount: number;
  likedBy: BoardObjectReactionPersonView[];
  dislikedBy: BoardObjectReactionPersonView[];
};

export type BoardObjectBaseView = {
  objectId: string;
  boardId: string;
  creatorUserId: string;
  creator: {
    userId: string;
    displayName: string;
  };
  transform: BoardObjectTransform;
  layer: number;
  locked: boolean;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type BoardImageObjectView = BoardObjectBaseView & {
  type: "image";
  payload: BoardImageObjectPayloadView;
  reactions: BoardObjectReactionStateView;
};

export type BoardTextObjectView = BoardObjectBaseView & {
  type: "text";
  payload: BoardTextObjectPayloadView;
  reactions: BoardObjectReactionStateView;
};

export type BoardStickyObjectView = BoardObjectBaseView & {
  type: "sticky";
  payload: BoardStickyObjectPayloadView;
  reactions: BoardObjectReactionStateView;
};

export type BoardMemberTagObjectView = BoardObjectBaseView & {
  type: "member_tag";
  payload: BoardMemberTagPayloadView;
  reactions: BoardObjectReactionStateView;
};

export type BoardStickerObjectView = BoardObjectBaseView & {
  type: "sticker";
  payload: BoardStickerPayloadView;
  reactions: null;
};

export type BoardObjectView =
  | BoardImageObjectView
  | BoardTextObjectView
  | BoardStickyObjectView
  | BoardMemberTagObjectView
  | BoardStickerObjectView;

export { BOARD_OBJECT_TYPES };
