import { z } from "zod";
import { INVITE_CONTENT } from "../constants/invite-content";
import { extractInvitationToken } from "../utils/extract-invitation-token";

export const inviteInspectFormSchema = z.object({
  inviteLink: z
    .string()
    .trim()
    .min(1, INVITE_CONTENT.inspect.validation.linkRequired)
    .refine(
      (value) => extractInvitationToken(value) !== null,
      INVITE_CONTENT.inspect.validation.linkInvalid,
    ),
  activationCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, INVITE_CONTENT.inspect.validation.codeFormat),
});

export type InviteInspectFormValues = z.infer<typeof inviteInspectFormSchema>;
