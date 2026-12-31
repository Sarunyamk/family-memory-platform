import { FAMILY_NAME_MAX_LENGTH, FAMILY_TIMEZONE_MAX_LENGTH } from "@/domain/constants/families";
import { isValidTimeZone } from "@/lib/validation/is-valid-time-zone";
import { z } from "zod";
import { FAMILY_SETTINGS_CONTENT } from "../constants/family-settings-content";

export const familySettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, FAMILY_SETTINGS_CONTENT.validation.nameRequired)
    .max(FAMILY_NAME_MAX_LENGTH, FAMILY_SETTINGS_CONTENT.validation.nameTooLong),
  timezone: z
    .string()
    .trim()
    .min(1, FAMILY_SETTINGS_CONTENT.validation.timezoneRequired)
    .max(FAMILY_TIMEZONE_MAX_LENGTH, FAMILY_SETTINGS_CONTENT.validation.timezoneTooLong)
    .refine(isValidTimeZone, { message: FAMILY_SETTINGS_CONTENT.validation.timezoneInvalid }),
});

export type FamilySettingsValues = z.infer<typeof familySettingsSchema>;
