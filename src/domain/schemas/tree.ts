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
