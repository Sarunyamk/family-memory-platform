import { z } from "zod";

export const TREE_READ_ROOT_CONTEXTS = ["family", "group"] as const;
export type TreeReadRootContext = (typeof TREE_READ_ROOT_CONTEXTS)[number];

export const treeReadQuerySchema = z
  .object({
    rootContext: z.enum(TREE_READ_ROOT_CONTEXTS).optional(),
    groupContext: z.string().uuid().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const rootContext = value.rootContext ?? "family";
    if (rootContext === "group" && !value.groupContext) {
      context.addIssue({
        code: "custom",
        path: ["groupContext"],
        message: "groupContext is required when rootContext is group",
      });
    }
    if (rootContext !== "group" && value.groupContext !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["groupContext"],
        message: "groupContext is only allowed when rootContext is group",
      });
    }
  });

export type ReadTreeQuery = z.infer<typeof treeReadQuerySchema>;

export const TREE_EXPORT_SCOPES = ["whole", "branch", "generation_range"] as const;
export type TreeExportScope = (typeof TREE_EXPORT_SCOPES)[number];

export const treeExportCreateSchema = z
  .object({
    scope: z.enum(TREE_EXPORT_SCOPES),
    rootContext: z.enum(TREE_READ_ROOT_CONTEXTS).optional(),
    groupContext: z.string().uuid().optional(),
    generationFrom: z.number().int().min(0).max(99).optional(),
    generationTo: z.number().int().min(0).max(99).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.scope === "branch") {
      if (value.generationFrom !== undefined || value.generationTo !== undefined) {
        context.addIssue({
          code: "custom",
          path: ["scope"],
          message: "generation range is only allowed when scope is generation_range",
        });
      }
      const rootContext = value.rootContext ?? "family";
      if (rootContext === "group" && !value.groupContext) {
        context.addIssue({
          code: "custom",
          path: ["groupContext"],
          message: "groupContext is required when rootContext is group",
        });
      }
      if (rootContext !== "group" && value.groupContext !== undefined) {
        context.addIssue({
          code: "custom",
          path: ["groupContext"],
          message: "groupContext is only allowed when rootContext is group",
        });
      }
      return;
    }
    if (value.rootContext !== undefined || value.groupContext !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["scope"],
        message: "rootContext/groupContext are only allowed when scope is branch",
      });
    }
    if (value.scope === "whole") {
      if (value.generationFrom !== undefined || value.generationTo !== undefined) {
        context.addIssue({
          code: "custom",
          path: ["scope"],
          message: "generation range is only allowed when scope is generation_range",
        });
      }
      return;
    }
    if (value.generationFrom === undefined || value.generationTo === undefined) {
      context.addIssue({
        code: "custom",
        path: [value.generationFrom === undefined ? "generationFrom" : "generationTo"],
        message: "generationFrom and generationTo are required for generation_range",
      });
      return;
    }
    if (value.generationFrom > value.generationTo) {
      context.addIssue({
        code: "custom",
        path: ["generationTo"],
        message: "generationTo must be greater than or equal to generationFrom",
      });
    }
  });

export type TreeExportCreateInput = z.infer<typeof treeExportCreateSchema>;
