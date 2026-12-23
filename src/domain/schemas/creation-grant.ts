import { z } from "zod";
import { usernameSchema } from "@/domain/schemas/account";

export const issueCreationGrantInputSchema = z
  .object({
    username: usernameSchema.optional(),
    userId: z.string().uuid().optional(),
  })
  .strict()
  .refine((value) => (value.username === undefined) !== (value.userId === undefined), {
    message: "Provide exactly one of username or userId",
  });

export type IssueCreationGrantInput = z.infer<typeof issueCreationGrantInputSchema>;
