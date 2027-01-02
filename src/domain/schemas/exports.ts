import { z } from "zod";
import { EXPORT_LIST_MAX_LIMIT } from "../constants/exports";

export const createMyExportInputSchema = z.object({}).strict();
export const createFamilyExportInputSchema = z.object({}).strict();

export const listExportsQuerySchema = z
  .object({
    cursor: z.string().min(1).max(512).optional(),
    limit: z.coerce.number().int().min(1).max(EXPORT_LIST_MAX_LIMIT).optional(),
  })
  .strict();

export const listMyExportsQuerySchema = listExportsQuerySchema;
export const listFamilyExportsQuerySchema = listExportsQuerySchema;

export type CreateMyExportInput = z.infer<typeof createMyExportInputSchema>;
export type CreateFamilyExportInput = z.infer<typeof createFamilyExportInputSchema>;
export type ListExportsQuery = z.infer<typeof listExportsQuerySchema>;
export type ListMyExportsQuery = ListExportsQuery;
export type ListFamilyExportsQuery = ListExportsQuery;
