import { z } from "zod";
import { BOARD_OBJECT_TYPES, BOARD_REACTION_VALUES } from "@/domain/constants/board-objects";

const uuidSchema = z.string().uuid();

const timestampSchema = z
  .string()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid timestamp");

export const restoreDeletedBoardObjectInputSchema = z
  .object({
    objectId: uuidSchema,
  })
  .strict();

const deletedBoardObjectRowSchema = z
  .object({
    id: uuidSchema,
    creatorUserId: uuidSchema,
    type: z.enum(BOARD_OBJECT_TYPES),
    x: z.number().finite(),
    y: z.number().finite(),
    width: z.number().finite(),
    height: z.number().finite(),
    rotation: z.number().finite(),
    layer: z.number().int(),
    locked: z.boolean(),
    payload: z.record(z.string(), z.unknown()),
    mediaId: uuidSchema.nullable(),
    memberId: uuidSchema.nullable(),
    revision: z.number().int().positive(),
    createdAt: timestampSchema,
  })
  .strict();

const deletedBoardObjectReactionSchema = z
  .object({
    userId: uuidSchema,
    reaction: z.enum(BOARD_REACTION_VALUES),
    createdAt: timestampSchema,
  })
  .strict();

/**
 * Server-generated snapshot stored with the board object DELETE idempotency
 * record. It is only read back by the same actor during the K1 undo window.
 */
export const deletedBoardObjectSnapshotSchema = z
  .object({
    familyId: uuidSchema,
    boardId: uuidSchema,
    object: deletedBoardObjectRowSchema,
    reactions: z.array(deletedBoardObjectReactionSchema),
  })
  .strict();

export type RestoreDeletedBoardObjectInput = z.infer<typeof restoreDeletedBoardObjectInputSchema>;

export type DeletedBoardObjectSnapshot = z.infer<typeof deletedBoardObjectSnapshotSchema>;
