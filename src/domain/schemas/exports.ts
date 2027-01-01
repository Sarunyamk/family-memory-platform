import { z } from "zod";
import { EXPORT_LIST_MAX_LIMIT } from "../constants/exports";

export const createMyExportInputSchema = z.object({}).strict();
export const createFamilyExportInputSchema = z.object({}).strict();

export const listMyExportsQuerySchema = z
  .object({
    cursor: z.string().min(1).max(512).optional(),
    limit: z.coerce.number().int().min(1).max(EXPORT_LIST_MAX_LIMIT).optional(),
  })
  .strict();

export type CreateMyExportInput = z.infer<typeof createMyExportInputSchema>;
export type CreateFamilyExportInput = z.infer<typeof createFamilyExportInputSchema>;
export type ListMyExportsQuery = z.infer<typeof listMyExportsQuerySchema>;
