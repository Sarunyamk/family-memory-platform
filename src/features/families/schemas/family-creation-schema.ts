import { FAMILY_NAME_MAX_LENGTH, FAMILY_TIMEZONE_MAX_LENGTH } from "@/domain/constants/families";
import { isValidTimeZone } from "@/lib/validation/is-valid-time-zone";
import { z } from "zod";
import { FAMILY_CREATION_CONTENT } from "../constants/family-creation-content";

export const familyCreationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, FAMILY_CREATION_CONTENT.validation.nameRequired)
    .max(FAMILY_NAME_MAX_LENGTH, FAMILY_CREATION_CONTENT.validation.nameTooLong),
  timezone: z
    .string()
    .trim()
    .min(1, FAMILY_CREATION_CONTENT.validation.timezoneRequired)
    .max(FAMILY_TIMEZONE_MAX_LENGTH, FAMILY_CREATION_CONTENT.validation.timezoneTooLong)
    .refine(isValidTimeZone, { message: FAMILY_CREATION_CONTENT.validation.timezoneInvalid }),
});

export type FamilyCreationValues = z.infer<typeof familyCreationSchema>;
