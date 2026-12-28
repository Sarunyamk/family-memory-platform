import { z } from "zod";
import { isValidBirthDay } from "@/domain/members/birth-date";
import { isValidLifeBookColorInput } from "@/domain/members/life-book-color";
import {
  MEMBER_LIFE_STATUSES,
  MEMBER_PROFILE_LIMITS,
  MEMBER_YEAR_BOUNDS,
} from "@/domain/constants/members";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import { parseYearDigits, type MemberProfileFormValues } from "../utils/member-profile-form";

const content = MEMBER_MANAGEMENT_CONTENT;

const optionalText = (maxLength: number, message: string) =>
  z.string().trim().max(maxLength, message);

export const memberProfileFormSchema = z
  .object({
    nickname: z
      .string()
      .trim()
      .min(1, content.validation.nicknameRequired)
      .max(MEMBER_PROFILE_LIMITS.nicknameMaxLength, content.validation.nicknameTooLong),
    alias: optionalText(MEMBER_PROFILE_LIMITS.aliasMaxLength, content.validation.aliasTooLong),
    birthMode: z.enum(["known", "unknown"]),
    birthYear: z.string(),
    birthMonth: z.string(),
    birthDay: z.string(),
    deathYear: z.string(),
    lifeStatus: z.enum(MEMBER_LIFE_STATUSES),
    lifeBookColor: z
      .string()
      .trim()
      .refine(
        (value) => value.length === 0 || isValidLifeBookColorInput(value),
        content.validation.lifeBookColorInvalid,
      ),
    occupation: optionalText(
      MEMBER_PROFILE_LIMITS.occupationMaxLength,
      content.validation.occupationTooLong,
    ),
    hobbies: optionalText(
      MEMBER_PROFILE_LIMITS.hobbiesMaxLength,
      content.validation.hobbiesTooLong,
    ),
    catchphrase: optionalText(
      MEMBER_PROFILE_LIMITS.catchphraseMaxLength,
      content.validation.catchphraseTooLong,
    ),
    likes: optionalText(MEMBER_PROFILE_LIMITS.likesMaxLength, content.validation.likesTooLong),
    dislikes: optionalText(
      MEMBER_PROFILE_LIMITS.dislikesMaxLength,
      content.validation.dislikesTooLong,
    ),
    bio: optionalText(MEMBER_PROFILE_LIMITS.bioMaxLength, content.validation.bioTooLong),
  })
  .superRefine((values, context) => {
    let birthYear: number | null = null;
    if (values.birthMode === "known") {
      birthYear = parseYearDigits(values.birthYear);
      if (birthYear === null) {
        context.addIssue({
          code: "custom",
          path: ["birthYear"],
          message: content.validation.birthYearRequired,
        });
      } else if (birthYear < MEMBER_YEAR_BOUNDS.min || birthYear > MEMBER_YEAR_BOUNDS.max) {
        birthYear = null;
        context.addIssue({
          code: "custom",
          path: ["birthYear"],
          message: content.validation.birthYearRange,
        });
      }
    }

    if (values.birthMode === "known") {
      const monthText = values.birthMonth.trim();
      const birthMonth = parseYearDigits(monthText);
      if (birthMonth === null || birthMonth < 1 || birthMonth > 12) {
        context.addIssue({
          code: "custom",
          path: ["birthMonth"],
          message:
            monthText.length === 0
              ? content.validation.birthMonthRequired
              : content.validation.birthMonthInvalid,
        });
      } else if (birthYear !== null) {
        const dayText = values.birthDay.trim();
        if (dayText.length > 0) {
          const birthDay = parseYearDigits(dayText);
          if (birthDay === null || !isValidBirthDay(birthYear, birthMonth, birthDay)) {
            context.addIssue({
              code: "custom",
              path: ["birthDay"],
              message: content.validation.birthDayInvalid,
            });
          }
        }
      }
    }

    const deathText = values.deathYear.trim();
    if (deathText.length > 0) {
      const deathYear = parseYearDigits(values.deathYear);
      if (
        deathYear === null ||
        deathYear < MEMBER_YEAR_BOUNDS.min ||
        deathYear > MEMBER_YEAR_BOUNDS.max
      ) {
        context.addIssue({
          code: "custom",
          path: ["deathYear"],
          message: content.validation.deathYearInvalid,
        });
        return;
      }
      if (birthYear !== null && deathYear < birthYear) {
        context.addIssue({
          code: "custom",
          path: ["deathYear"],
          message: content.validation.deathBeforeBirth,
        });
      }
    }
  }) satisfies z.ZodType<MemberProfileFormValues>;
