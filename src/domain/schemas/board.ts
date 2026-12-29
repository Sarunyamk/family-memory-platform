import { z } from "zod";
import {
  BOARD_LIMITS,
  BOARD_STATUSES,
  BOARD_THEMES,
  type BoardStatus,
  type BoardTheme,
} from "@/domain/constants/boards";
import type { BoardObjectView } from "@/domain/schemas/board-object";

function normalizePlainText(value: string): string {
  return value.normalize("NFC");
}

const boardNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(BOARD_LIMITS.nameMaxLength)
  .transform(normalizePlainText);

const boardDescriptionSchema = z
  .string()
  .trim()
  .min(1)
  .max(BOARD_LIMITS.descriptionMaxLength)
  .transform(normalizePlainText)
  .nullable()
  .optional();

const boardThemeSchema = z.enum(BOARD_THEMES);
const expectedBoardRevisionSchema = z.number().int().positive();
const expectedSpaceRevisionSchema = z.number().int().positive();

export const createBoardInputSchema = z
  .object({
    name: boardNameSchema,
    description: boardDescriptionSchema,
    theme: boardThemeSchema.optional(),
  })
  .strict();

export const updateBoardInputSchema = z
  .object({
    name: boardNameSchema.optional(),
    description: boardDescriptionSchema,
    theme: boardThemeSchema.optional(),
    expectedBoardRevision: expectedBoardRevisionSchema,
  })
  .strict()
  .superRefine((value, context) => {
    const hasBoardField =
      value.name !== undefined || value.description !== undefined || value.theme !== undefined;
    if (!hasBoardField) {
      context.addIssue({
        code: "custom",
        path: ["body"],
        message: "At least one board field is required",
      });
    }
  });

export const boardSheetLayoutInputSchema = z
  .object({
    x: z.number().int().min(BOARD_LIMITS.sheetXMin).max(BOARD_LIMITS.sheetXMax),
    y: z.number().int().min(BOARD_LIMITS.sheetYMin).max(BOARD_LIMITS.sheetYMax),
    width: z.number().int().min(BOARD_LIMITS.sheetWidthMin).max(BOARD_LIMITS.sheetWidthMax),
    height: z.number().int().min(BOARD_LIMITS.sheetHeightMin).max(BOARD_LIMITS.sheetHeightMax),
    expectedSpaceRevision: expectedSpaceRevisionSchema,
  })
  .strict();

export const boardLifecycleInputSchema = z
  .object({
    expectedBoardRevision: expectedBoardRevisionSchema,
    confirmActiveEdits: z.literal(true).optional(),
  })
  .strict();

export const deleteBoardInputSchema = z
  .object({
    confirmPermanent: z.literal(true),
    expectedBoardRevision: expectedBoardRevisionSchema,
  })
  .strict();

export const listBoardsQuerySchema = z
  .object({
    cursor: z.string().min(1).max(2048).optional(),
    limit: z.coerce.number().int().min(1).max(BOARD_LIMITS.listMaxLimit).optional(),
  })
  .strict();

export type CreateBoardInput = z.infer<typeof createBoardInputSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardInputSchema>;
export type BoardSheetLayoutInput = z.infer<typeof boardSheetLayoutInputSchema>;
export type BoardLifecycleInput = z.infer<typeof boardLifecycleInputSchema>;
export type DeleteBoardInput = z.infer<typeof deleteBoardInputSchema>;
export type ListBoardsQuery = z.infer<typeof listBoardsQuerySchema>;

export type BoardSheetView = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type BoardCreatorView = {
  userId: string;
  displayName: string;
};

export type BoardView = {
  boardId: string;
  familyId: string;
  name: string;
  description: string | null;
  theme: BoardTheme;
  status: BoardStatus;
  archived: boolean;
  sheet: BoardSheetView;
  boardRevision: number;
  spaceRevision: number;
  creatorUserId: string;
  creator: BoardCreatorView;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

export type BoardCountsView = {
  objects: number;
  images: number;
};

export type BoardListView = BoardView & {
  counts: BoardCountsView;
};

export type BoardDetailView = BoardView & {
  counts: BoardCountsView;
  objects: BoardObjectView[];
};

export type BoardListData = {
  items: BoardListView[];
  pageInfo: {
    nextCursor: string | null;
    hasMore: boolean;
  };
};

export { BOARD_STATUSES };
