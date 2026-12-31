import { GROUP_DESCRIPTION_MAX_LENGTH, GROUP_NAME_MAX_LENGTH } from "@/domain/constants/groups";
import { z } from "zod";
import { GROUPS_CONTENT } from "../constants/groups-content";

export const groupFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, GROUPS_CONTENT.validation.nameRequired)
    .max(GROUP_NAME_MAX_LENGTH, GROUPS_CONTENT.validation.nameTooLong),
  description: z
    .string()
    .trim()
    .max(GROUP_DESCRIPTION_MAX_LENGTH, GROUPS_CONTENT.validation.descriptionTooLong),
});

export type GroupFormValues = z.infer<typeof groupFormSchema>;
