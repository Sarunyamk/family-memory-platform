import type { MemberLifeStatus } from "@/domain/constants/members";
import type { CreateMemberInput, UpdateMemberProfileInput } from "@/domain/schemas/member";
import type { MemberProfileSource } from "../types";
import { MEMBER_LIFE_STATUS_PRESENTATION } from "../constants/member-display";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";

export type MemberBirthMode = "known" | "unknown";

export type MemberProfileFormValues = {
  nickname: string;
  alias: string;
  birthMode: MemberBirthMode;
  birthYear: string;
  deathYear: string;
  lifeStatus: MemberLifeStatus;
  occupation: string;
  hobbies: string;
  catchphrase: string;
  likes: string;
  dislikes: string;
  bio: string;
};

export type MemberProfileFormField = Exclude<keyof MemberProfileFormValues, "birthMode">;

export const MEMBER_PROFILE_FORM_FIELDS: readonly MemberProfileFormField[] = [
  "nickname",
  "alias",
  "birthYear",
  "deathYear",
  "lifeStatus",
  "occupation",
  "hobbies",
  "catchphrase",
  "likes",
  "dislikes",
  "bio",
];

export const EMPTY_MEMBER_PROFILE_FORM_VALUES: MemberProfileFormValues = {
  nickname: "",
  alias: "",
  birthMode: "known",
  birthYear: "",
  deathYear: "",
  lifeStatus: "unknown",
  occupation: "",
  hobbies: "",
  catchphrase: "",
  likes: "",
  dislikes: "",
  bio: "",
};

export type MemberProfileSummaryItem = {
  label: string;
  value: string;
};

/** Parses a B.E. year typed as digits; rejects decimals, signs, and text. */
export function parseYearDigits(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function requireBirthYear(value: string): number {
  const parsed = parseYearDigits(value);
  if (parsed === null) throw new RangeError("Birth year is invalid");
  return parsed;
}

function optionalDeathYear(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const parsed = parseYearDigits(value);
  if (parsed === null) throw new RangeError("Death year is invalid");
  return parsed;
}

function birthFields(values: MemberProfileFormValues): {
  birthYear?: number | null;
  birthYearUnknown: boolean;
} {
  if (values.birthMode === "unknown") {
    return { birthYear: null, birthYearUnknown: true };
  }
  return { birthYear: requireBirthYear(values.birthYear), birthYearUnknown: false };
}

export type MemberCreateMediaInput = {
  portraitMediaId?: string | null;
  cardImageMediaId?: string | null;
};

/** Builds the create-member request body from validated form values. */
export function buildCreateMemberPayload(
  values: MemberProfileFormValues,
  confirmDuplicateNickname = false,
  media: MemberCreateMediaInput = {},
): CreateMemberInput {
  const birth = birthFields(values);
  const portraitMediaId = media.portraitMediaId ?? null;
  const cardImageMediaId = media.cardImageMediaId ?? null;
  return {
    nickname: values.nickname.trim(),
    alias: optionalText(values.alias),
    ...(birth.birthYearUnknown
      ? { birthYearUnknown: true }
      : { birthYear: birth.birthYear ?? undefined }),
    deathYear: optionalDeathYear(values.deathYear),
    lifeStatus: values.lifeStatus,
    occupation: optionalText(values.occupation),
    hobbies: optionalText(values.hobbies),
    catchphrase: optionalText(values.catchphrase),
    likes: optionalText(values.likes),
    dislikes: optionalText(values.dislikes),
    bio: optionalText(values.bio),
    ...(portraitMediaId ? { portraitMediaId } : {}),
    ...(cardImageMediaId ? { cardImageMediaId } : {}),
    ...(confirmDuplicateNickname ? { confirmDuplicateNickname: true } : {}),
  };
}

/** Builds the full profile PATCH body with the current expected revision. */
export function buildUpdateMemberProfilePayload(
  values: MemberProfileFormValues,
  expectedProfileRevision: number,
): UpdateMemberProfileInput {
  const birth = birthFields(values);
  return {
    nickname: values.nickname.trim(),
    alias: optionalText(values.alias),
    ...birth,
    deathYear: optionalDeathYear(values.deathYear),
    lifeStatus: values.lifeStatus,
    occupation: optionalText(values.occupation),
    hobbies: optionalText(values.hobbies),
    catchphrase: optionalText(values.catchphrase),
    likes: optionalText(values.likes),
    dislikes: optionalText(values.dislikes),
    bio: optionalText(values.bio),
    expectedProfileRevision,
  };
}

/** Converts a member profile API view into editable form values. */
export function memberProfileToFormValues(
  profile: Pick<
    MemberProfileSource,
    | "nickname"
    | "alias"
    | "birthYear"
    | "birthYearUnknown"
    | "deathYear"
    | "lifeStatus"
    | "occupation"
    | "hobbies"
    | "catchphrase"
    | "likes"
    | "dislikes"
    | "bio"
  >,
): MemberProfileFormValues {
  const unknownBirth = profile.birthYearUnknown || profile.birthYear === null;
  return {
    nickname: profile.nickname,
    alias: profile.alias ?? "",
    birthMode: unknownBirth ? "unknown" : "known",
    birthYear: unknownBirth ? "" : String(profile.birthYear),
    deathYear: profile.deathYear === null ? "" : String(profile.deathYear),
    lifeStatus: profile.lifeStatus,
    occupation: profile.occupation ?? "",
    hobbies: profile.hobbies ?? "",
    catchphrase: profile.catchphrase ?? "",
    likes: profile.likes ?? "",
    dislikes: profile.dislikes ?? "",
    bio: profile.bio ?? "",
  };
}

/** Formats recent server values for the profile conflict review banner. */
export function buildLatestMemberSummary(
  profile: Pick<
    MemberProfileSource,
    | "nickname"
    | "alias"
    | "birthYear"
    | "birthYearUnknown"
    | "deathYear"
    | "lifeStatus"
    | "occupation"
    | "hobbies"
    | "catchphrase"
    | "likes"
    | "dislikes"
    | "bio"
  >,
): MemberProfileSummaryItem[] {
  const labels = MEMBER_MANAGEMENT_CONTENT.latestSummary;
  const empty = MEMBER_MANAGEMENT_CONTENT.emptyValue;
  const unknownBirth =
    profile.birthYearUnknown || profile.birthYear === null
      ? MEMBER_MANAGEMENT_CONTENT.unknownBirthLabel
      : `พ.ศ. ${profile.birthYear}`;
  return [
    { label: labels.nickname, value: profile.nickname },
    { label: labels.alias, value: profile.alias ?? empty },
    { label: labels.birth, value: unknownBirth },
    {
      label: labels.death,
      value: profile.deathYear === null ? empty : `พ.ศ. ${profile.deathYear}`,
    },
    {
      label: labels.lifeStatus,
      value: MEMBER_LIFE_STATUS_PRESENTATION[profile.lifeStatus].label,
    },
    { label: labels.occupation, value: profile.occupation ?? empty },
    { label: labels.hobbies, value: profile.hobbies ?? empty },
    { label: labels.catchphrase, value: profile.catchphrase ?? empty },
    { label: labels.likes, value: profile.likes ?? empty },
    { label: labels.dislikes, value: profile.dislikes ?? empty },
    { label: labels.bio, value: profile.bio ?? empty },
  ];
}

export type ResolvedMemberFieldError = {
  field: MemberProfileFormField;
  message: string;
};

/** Maps server field error codes into Thai messages for known member fields. */
export function resolveMemberFieldError(
  field: string,
  code: string,
): ResolvedMemberFieldError | null {
  const formField = field === "birthYearUnknown" ? "birthYear" : field;
  if (!(MEMBER_PROFILE_FORM_FIELDS as readonly string[]).includes(formField)) return null;
  const validation = MEMBER_MANAGEMENT_CONTENT.validation;
  let message: string = validation.invalidField;
  if (formField === "deathYear" && code === "BEFORE_BIRTH_YEAR") {
    message = validation.deathBeforeBirth;
  } else if (formField === "birthYear") {
    message =
      code === "CONFLICTS_WITH_BIRTH_YEAR"
        ? validation.birthYearConflicts
        : code === "REQUIRED_OR_UNKNOWN" ||
            code === "BIRTH_YEAR_REQUIRED" ||
            code === "REQUIRED" ||
            code === "INVALID_TYPE" ||
            code === "INVALID_FORMAT"
          ? validation.birthYearRequired
          : validation.birthYearRange;
  } else if (formField === "nickname") {
    message = code === "INVALID_LENGTH" ? validation.nicknameTooLong : validation.nicknameRequired;
  } else if (formField === "alias") {
    message = validation.aliasTooLong;
  } else if (formField === "occupation") {
    message = validation.occupationTooLong;
  } else if (formField === "hobbies") {
    message = validation.hobbiesTooLong;
  } else if (formField === "catchphrase") {
    message = validation.catchphraseTooLong;
  } else if (formField === "likes") {
    message = validation.likesTooLong;
  } else if (formField === "dislikes") {
    message = validation.dislikesTooLong;
  } else if (formField === "bio") {
    message = validation.bioTooLong;
  }
  return { field: formField as MemberProfileFormField, message };
}
