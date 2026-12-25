import {
  RELATIONSHIP_LIMITS,
  RELATIONSHIP_SUBTYPES_BY_KIND,
  RELATIONSHIP_WARNINGS,
  type RelationshipKind,
  type RelationshipSubtype,
} from "@/domain/constants/relationships";
import type {
  CreateRelationshipInput,
  UpdateRelationshipInput,
} from "@/domain/schemas/relationship";
import type { ApiFieldError } from "@/lib/api/api-envelope";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import type {
  MemberRelationshipCandidate,
  MemberRelationshipRowView,
  RelationshipApiView,
} from "../types";
import { parseYearDigits } from "./member-profile-form";

export type RelationshipDirection = "focus_is_child" | "focus_is_parent" | "partner";

export type RelationshipFormValues = {
  direction: RelationshipDirection;
  relativeMemberId: string;
  subtype: RelationshipSubtype;
  roleLabel: string;
  startedYear: string;
  endedYear: string;
};

export type RelationshipFormField =
  "relativeMemberId" | "subtype" | "roleLabel" | "startedYear" | "endedYear";

export type RelationshipFormErrors = Partial<Record<RelationshipFormField, string>>;

export type RelationshipEditFormValues = {
  subtype: RelationshipSubtype;
  roleLabel: string;
  startedYear: string;
  endedYear: string;
};

export type RelationshipEditFormField = "subtype" | "roleLabel" | "startedYear" | "endedYear";
export type RelationshipEditFormErrors = Partial<Record<RelationshipEditFormField, string>>;

export type InitialRelationshipRow = {
  rowId: string;
  values: RelationshipFormValues;
};

export type InitialRelationshipSaved = {
  key: string;
  label: string;
};

export type InitialRelationshipsValidation =
  | { ok: true }
  | {
      ok: false;
      errorsByRow: Record<string, RelationshipFormErrors>;
      formError: string | null;
      firstInvalid: { rowId: string; field: RelationshipFormField } | null;
    };

const content = MEMBER_RELATIONSHIP_CONTENT;
const validation = content.validation;

export const RELATIONSHIP_ADD_ID_PREFIX = "member-relationship-add";
export const RELATIONSHIP_EDIT_ID_PREFIX = "member-relationship-edit";

export const RELATIONSHIP_FIELD_ID_SUFFIX: Record<RelationshipFormField | "direction", string> = {
  direction: "direction",
  relativeMemberId: "relative",
  subtype: "subtype",
  roleLabel: "role-label",
  startedYear: "started-year",
  endedYear: "ended-year",
};

const INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER = "__new_member__";

export function relationshipFieldId(
  prefix: string,
  field: RelationshipFormField | "direction",
): string {
  return `${prefix}-${RELATIONSHIP_FIELD_ID_SUFFIX[field]}`;
}

export function relationshipKindForDirection(direction: RelationshipDirection): RelationshipKind {
  return direction === "partner" ? "partner" : "parent_child";
}

export function relationshipDirectionOptions(
  focusLabel: string,
): ReadonlyArray<{ value: RelationshipDirection; label: string }> {
  return [
    {
      value: "focus_is_child",
      label: `${focusLabel} ${content.directionSuffix.focusIsChild}`,
    },
    {
      value: "focus_is_parent",
      label: `${focusLabel} ${content.directionSuffix.focusIsParent}`,
    },
    {
      value: "partner",
      label: `${focusLabel} ${content.directionSuffix.partner}`,
    },
  ];
}

export function relationshipSubtypeOptionsForKind(
  kind: RelationshipKind,
): ReadonlyArray<{ value: RelationshipSubtype; label: string }> {
  const subtypes = RELATIONSHIP_SUBTYPES_BY_KIND[kind] as readonly RelationshipSubtype[];
  return subtypes.map((value) => ({ value, label: content.subtypeLabels[value] }));
}

export function relationshipSubtypeOptions(
  direction: RelationshipDirection,
): ReadonlyArray<{ value: RelationshipSubtype; label: string }> {
  return relationshipSubtypeOptionsForKind(relationshipKindForDirection(direction));
}

export function normalizeSubtypeForDirection(
  subtype: RelationshipSubtype,
  direction: RelationshipDirection,
): RelationshipSubtype {
  const kind = relationshipKindForDirection(direction);
  const allowed = RELATIONSHIP_SUBTYPES_BY_KIND[kind] as readonly RelationshipSubtype[];
  return allowed.includes(subtype) ? subtype : (allowed[0] ?? "biological");
}

export function defaultRelationshipFormValues(
  direction: RelationshipDirection = "focus_is_child",
): RelationshipFormValues {
  return {
    direction,
    relativeMemberId: "",
    subtype: normalizeSubtypeForDirection("biological", direction),
    roleLabel: "",
    startedYear: "",
    endedYear: "",
  };
}

export function createInitialRelationshipRow(rowId: string): InitialRelationshipRow {
  return { rowId, values: defaultRelationshipFormValues() };
}

export function applyRelationshipDirection(
  values: RelationshipFormValues,
  direction: RelationshipDirection,
): RelationshipFormValues {
  return {
    ...values,
    direction,
    subtype: normalizeSubtypeForDirection(values.subtype, direction),
    ...(direction === "partner" ? {} : { startedYear: "", endedYear: "" }),
  };
}

export function formatRelationshipCandidateLabel(candidate: MemberRelationshipCandidate): string {
  const aliasPart = candidate.alias ? ` (${candidate.alias})` : "";
  return `${candidate.nickname}${aliasPart}`;
}

/** Compact Thai label for an initial relationship saved during member creation. */
export function formatInitialSavedRelationshipLabel(
  values: Pick<RelationshipFormValues, "direction" | "subtype">,
  relativeLabel: string,
): string {
  const focusLabel = content.initial.focusLabel;
  const subtype = content.subtypeLabels[values.subtype];
  const phrase =
    values.direction === "focus_is_child"
      ? `${focusLabel}เป็นลูกของ ${relativeLabel}`
      : values.direction === "focus_is_parent"
        ? `${focusLabel}เป็นพ่อแม่ของ ${relativeLabel}`
        : `${focusLabel}เป็นคู่สมรส/คู่ครองของ ${relativeLabel}`;
  return `${phrase} (${subtype})`;
}

function normalizeRoleLabel(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

type OptionalYearResult = { ok: true; value: number | null } | { ok: false };

function parseOptionalRelationshipYear(raw: string): OptionalYearResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { ok: true, value: null };
  const parsed = parseYearDigits(raw);
  if (parsed === null || parsed < 1 || parsed > 9999) return { ok: false };
  return { ok: true, value: parsed };
}

function requireOptionalRelationshipYear(raw: string): number | null {
  const parsed = parseOptionalRelationshipYear(raw);
  if (!parsed.ok) throw new RangeError("Relationship year is invalid");
  return parsed.value;
}

export function resolveRelationshipEndpoints(params: {
  focusMemberId: string;
  values: Pick<RelationshipFormValues, "direction" | "relativeMemberId">;
}): { kind: RelationshipKind; fromMemberId: string; toMemberId: string } {
  const { focusMemberId, values } = params;
  const kind = relationshipKindForDirection(values.direction);
  if (kind === "partner") {
    return { kind, fromMemberId: focusMemberId, toMemberId: values.relativeMemberId };
  }
  if (values.direction === "focus_is_child") {
    return { kind, fromMemberId: values.relativeMemberId, toMemberId: focusMemberId };
  }
  return { kind, fromMemberId: focusMemberId, toMemberId: values.relativeMemberId };
}

function partnerYearsFromValues(values: { startedYear: string; endedYear: string }): {
  startedYear: number | null;
  endedYear: number | null;
} {
  return {
    startedYear: requireOptionalRelationshipYear(values.startedYear),
    endedYear: requireOptionalRelationshipYear(values.endedYear),
  };
}

/** Builds a create-relationship POST body from validated initial/add form values. */
export function buildCreateRelationshipPayload(params: {
  focusMemberId: string;
  values: RelationshipFormValues;
  expectedTreeRevision: number;
  confirmWarnings?: boolean;
}): CreateRelationshipInput {
  const { focusMemberId, values, expectedTreeRevision, confirmWarnings = false } = params;
  const endpoints = resolveRelationshipEndpoints({ focusMemberId, values });
  const partnerYears = endpoints.kind === "partner" ? partnerYearsFromValues(values) : null;
  return {
    kind: endpoints.kind,
    fromMemberId: endpoints.fromMemberId,
    toMemberId: endpoints.toMemberId,
    subtype: values.subtype,
    roleLabel: normalizeRoleLabel(values.roleLabel),
    ...(partnerYears ? partnerYears : {}),
    ...(confirmWarnings ? { confirmWarnings: true } : {}),
    expectedTreeRevision,
  };
}

/** Builds a relationship PATCH body; participants never change on edit. */
export function buildUpdateRelationshipPayload(params: {
  kind: RelationshipKind;
  values: RelationshipEditFormValues;
  expectedTreeRevision: number;
  confirmWarnings?: boolean;
}): UpdateRelationshipInput {
  const { kind, values, expectedTreeRevision, confirmWarnings = false } = params;
  const partnerYears = kind === "partner" ? partnerYearsFromValues(values) : null;
  return {
    subtype: values.subtype,
    roleLabel: normalizeRoleLabel(values.roleLabel),
    ...(partnerYears ? partnerYears : {}),
    ...(confirmWarnings ? { confirmWarnings: true } : {}),
    expectedTreeRevision,
  };
}

export function relationshipRowToEditValues(
  row: Pick<MemberRelationshipRowView, "subtype" | "roleLabel" | "startedYear" | "endedYear">,
): RelationshipEditFormValues {
  return {
    subtype: row.subtype,
    roleLabel: row.roleLabel ?? "",
    startedYear: row.startedYear === null ? "" : String(row.startedYear),
    endedYear: row.endedYear === null ? "" : String(row.endedYear),
  };
}

function validatePartnerYearFields(
  values: { startedYear: string; endedYear: string },
  errors: { startedYear?: string; endedYear?: string },
): void {
  const started = parseOptionalRelationshipYear(values.startedYear);
  const ended = parseOptionalRelationshipYear(values.endedYear);
  if (!started.ok) errors.startedYear = validation.yearInvalid;
  if (!ended.ok) errors.endedYear = validation.yearInvalid;
  if (
    started.ok &&
    ended.ok &&
    started.value !== null &&
    ended.value !== null &&
    ended.value < started.value
  ) {
    errors.endedYear = validation.endedBeforeStarted;
  }
}

function validateRelationshipShapeFields(params: {
  kind: RelationshipKind;
  subtype: RelationshipSubtype;
  roleLabel: string;
  startedYear: string;
  endedYear: string;
}): { ok: true } | { ok: false; errors: RelationshipFormErrors } {
  const errors: RelationshipFormErrors = {};
  const allowed = RELATIONSHIP_SUBTYPES_BY_KIND[params.kind] as readonly RelationshipSubtype[];
  if (!params.subtype) {
    errors.subtype = validation.subtypeRequired;
  } else if (!allowed.includes(params.subtype)) {
    errors.subtype = validation.subtypeInvalid;
  }
  if (params.roleLabel.trim().length > RELATIONSHIP_LIMITS.roleLabelMaxLength) {
    errors.roleLabel = validation.roleLabelTooLong;
  }
  if (params.kind === "partner") {
    validatePartnerYearFields(
      { startedYear: params.startedYear, endedYear: params.endedYear },
      errors,
    );
  }
  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors };
}

function relationshipPairDuplicateMessage(params: {
  kind: RelationshipKind;
  focusMemberId: string;
  relativeMemberId: string;
  direction: RelationshipDirection;
  existing: ReadonlyArray<Pick<MemberRelationshipRowView, "kind" | "fromMemberId" | "toMemberId">>;
}): string | null {
  const { kind, focusMemberId, relativeMemberId, direction, existing } = params;
  for (const row of existing) {
    if (row.kind !== kind) continue;
    if (kind === "partner") {
      const involvesPair =
        (row.fromMemberId === focusMemberId && row.toMemberId === relativeMemberId) ||
        (row.fromMemberId === relativeMemberId && row.toMemberId === focusMemberId);
      if (involvesPair) return validation.duplicate;
      continue;
    }
    const endpoints = resolveRelationshipEndpoints({
      focusMemberId,
      values: { direction, relativeMemberId },
    });
    if (row.fromMemberId === endpoints.fromMemberId && row.toMemberId === endpoints.toMemberId) {
      return validation.duplicate;
    }
    if (row.fromMemberId === endpoints.toMemberId && row.toMemberId === endpoints.fromMemberId) {
      return validation.reverseParentCycle;
    }
  }
  return null;
}

/** Client validation for the add-relationship form; mirrors server shape rules. */
export function validateRelationshipFormValues(params: {
  values: RelationshipFormValues;
  candidates: readonly MemberRelationshipCandidate[];
  focusMemberId: string;
  existingRelationships?: ReadonlyArray<
    Pick<MemberRelationshipRowView, "kind" | "fromMemberId" | "toMemberId">
  >;
}): RelationshipFormErrors {
  const { values, candidates, focusMemberId, existingRelationships = [] } = params;
  const errors: RelationshipFormErrors = {};
  const kind = relationshipKindForDirection(values.direction);
  const candidateIds = new Set(candidates.map((candidate) => candidate.memberId));
  if (!values.relativeMemberId) {
    errors.relativeMemberId = validation.relativeRequired;
  } else if (values.relativeMemberId === focusMemberId) {
    errors.relativeMemberId = validation.relativeSelf;
  } else if (!candidateIds.has(values.relativeMemberId)) {
    errors.relativeMemberId = validation.relativeInvalid;
  }
  const shape = validateRelationshipShapeFields({
    kind,
    subtype: values.subtype,
    roleLabel: values.roleLabel,
    startedYear: values.startedYear,
    endedYear: values.endedYear,
  });
  if (!shape.ok) Object.assign(errors, shape.errors);
  if (!errors.relativeMemberId && !errors.subtype) {
    const duplicate = relationshipPairDuplicateMessage({
      kind,
      focusMemberId,
      relativeMemberId: values.relativeMemberId,
      direction: values.direction,
      existing: existingRelationships,
    });
    if (duplicate) errors.relativeMemberId = duplicate;
  }
  return errors;
}

/** Client validation for editing subtype/role label/partner years. */
export function validateRelationshipEditValues(params: {
  kind: RelationshipKind;
  values: RelationshipEditFormValues;
}): RelationshipEditFormErrors {
  const errors: RelationshipEditFormErrors = {};
  const allowed = RELATIONSHIP_SUBTYPES_BY_KIND[params.kind] as readonly RelationshipSubtype[];
  if (!params.values.subtype) {
    errors.subtype = validation.subtypeRequired;
  } else if (!allowed.includes(params.values.subtype)) {
    errors.subtype = validation.subtypeInvalid;
  }
  if (params.values.roleLabel.trim().length > RELATIONSHIP_LIMITS.roleLabelMaxLength) {
    errors.roleLabel = validation.roleLabelTooLong;
  }
  if (params.kind === "partner") {
    const yearErrors: { startedYear?: string; endedYear?: string } = {};
    validatePartnerYearFields(
      {
        startedYear: params.values.startedYear,
        endedYear: params.values.endedYear,
      },
      yearErrors,
    );
    if (yearErrors.startedYear) errors.startedYear = yearErrors.startedYear;
    if (yearErrors.endedYear) errors.endedYear = yearErrors.endedYear;
  }
  return errors;
}

export function hasRelationshipErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

export function initialRelationshipIntentKey(values: RelationshipFormValues): string {
  return `${relationshipKindForDirection(values.direction)}:${values.relativeMemberId}`;
}

const RELATIONSHIP_FORM_FIELD_ORDER: readonly RelationshipFormField[] = [
  "relativeMemberId",
  "subtype",
  "roleLabel",
  "startedYear",
  "endedYear",
];

/** Validates all pending initial-relationship rows, including duplicates across rows. */
export function validateInitialRelationships(params: {
  rows: readonly InitialRelationshipRow[];
  candidates: readonly MemberRelationshipCandidate[];
  saved?: readonly InitialRelationshipSaved[];
}): InitialRelationshipsValidation {
  const { rows, candidates, saved = [] } = params;
  if (candidates.length === 0) return { ok: true };
  if (rows.length === 0 && saved.length === 0) {
    return {
      ok: false,
      errorsByRow: {},
      formError: validation.rowsRequired,
      firstInvalid: null,
    };
  }
  const errorsByRow: Record<string, RelationshipFormErrors> = {};
  const seen = new Map<string, RelationshipDirection>();
  for (const item of saved) {
    const direction: RelationshipDirection = item.key.startsWith("partner:")
      ? "partner"
      : "focus_is_child";
    seen.set(item.key, direction);
  }
  let firstInvalid: { rowId: string; field: RelationshipFormField } | null = null;
  for (const row of rows) {
    const errors = validateRelationshipFormValues({
      values: row.values,
      candidates,
      focusMemberId: INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
      existingRelationships: [],
    });
    const kind = relationshipKindForDirection(row.values.direction);
    const key = initialRelationshipIntentKey(row.values);
    if (!errors.relativeMemberId && seen.has(key)) {
      const previousDirection = seen.get(key);
      errors.relativeMemberId =
        kind === "parent_child" && previousDirection !== row.values.direction
          ? validation.reverseParentCycle
          : validation.duplicate;
    }
    if (!seen.has(key)) seen.set(key, row.values.direction);
    if (Object.keys(errors).length > 0) {
      errorsByRow[row.rowId] = errors;
      if (!firstInvalid) {
        const field = RELATIONSHIP_FORM_FIELD_ORDER.find((entry) => Boolean(errors[entry]));
        if (field) firstInvalid = { rowId: row.rowId, field };
      }
    }
  }
  if (Object.keys(errorsByRow).length > 0) {
    return {
      ok: false,
      errorsByRow,
      formError: null,
      firstInvalid,
    };
  }
  return { ok: true };
}

export function readRelationshipWarningCodes(
  details: Record<string, unknown> | undefined,
): string[] {
  const warnings = details?.warnings;
  if (!Array.isArray(warnings)) return [];
  const codes = warnings.filter((entry): entry is string => typeof entry === "string");
  return [...new Set(codes)];
}

/** Maps server warning codes to Thai confirmation messages, keeping unknown codes generic. */
export function formatRelationshipWarningMessages(codes: readonly string[]): string[] {
  const messages = content.warnings;
  const mapped = codes.map((code) => {
    if (code === RELATIONSHIP_WARNINGS.moreThanTwoBiologicalParents) {
      return messages.messages.MORE_THAN_TWO_BIOLOGICAL_PARENTS;
    }
    if (code === RELATIONSHIP_WARNINGS.partnerBloodRelative) {
      return messages.messages.PARTNER_BLOOD_RELATIVE;
    }
    return messages.unknown;
  });
  const unique = [...new Set(mapped)];
  return unique.length > 0 ? unique : [messages.unknown];
}

/** Maps server relationship field-error codes into Thai relationship form errors. */
export function mapRelationshipFieldErrors(
  fieldErrors: readonly ApiFieldError[] | undefined,
  options: { includeRelative?: boolean } = {},
): { errors: RelationshipFormErrors; hasUnmapped: boolean } {
  const { includeRelative = true } = options;
  const errors: RelationshipFormErrors = {};
  let hasUnmapped = false;
  for (const fieldError of fieldErrors ?? []) {
    if (fieldError.field === "toMemberId" || fieldError.field === "fromMemberId") {
      if (includeRelative) errors.relativeMemberId = validation.relativeInvalid;
      else hasUnmapped = true;
      continue;
    }
    if (fieldError.field === "subtype") {
      errors.subtype = validation.subtypeInvalid;
      continue;
    }
    if (fieldError.field === "roleLabel") {
      errors.roleLabel =
        fieldError.code === "INVALID_LENGTH" || fieldError.code === "TOO_LONG"
          ? validation.roleLabelTooLong
          : validation.invalidField;
      continue;
    }
    if (fieldError.field === "startedYear" || fieldError.field === "endedYear") {
      const key = fieldError.field;
      errors[key] =
        fieldError.code === "BEFORE_STARTED_YEAR"
          ? validation.endedBeforeStarted
          : validation.yearInvalid;
      continue;
    }
    hasUnmapped = true;
  }
  return { errors, hasUnmapped };
}

export function buildRelationshipRowFromApi(params: {
  relationship: RelationshipApiView;
  focusMemberId: string;
  focusNickname: string;
  relativeMemberId: string;
  relativeNickname: string;
}): MemberRelationshipRowView {
  const { relationship, focusMemberId, focusNickname, relativeMemberId, relativeNickname } = params;
  const nicknameFor = (memberId: string): string => {
    if (memberId === focusMemberId) return focusNickname;
    if (memberId === relativeMemberId) return relativeNickname;
    return "—";
  };
  return {
    relationshipId: relationship.relationshipId,
    kind: relationship.kind,
    fromMemberId: relationship.fromMemberId,
    toMemberId: relationship.toMemberId,
    fromNickname: nicknameFor(relationship.fromMemberId),
    toNickname: nicknameFor(relationship.toMemberId),
    subtype: relationship.subtype,
    roleLabel: relationship.roleLabel,
    startedYear: relationship.startedYear,
    endedYear: relationship.endedYear,
    deletedAt: null,
  };
}

export function mergeRelationshipRowUpdate(
  row: MemberRelationshipRowView,
  relationship: RelationshipApiView,
): MemberRelationshipRowView {
  return {
    ...row,
    subtype: relationship.subtype,
    roleLabel: relationship.roleLabel,
    startedYear: relationship.startedYear,
    endedYear: relationship.endedYear,
    deletedAt: null,
  };
}

export function formatRelationshipHeadline(
  row: Pick<MemberRelationshipRowView, "kind" | "fromNickname" | "toNickname">,
): string {
  return row.kind === "parent_child"
    ? `${row.fromNickname} เป็นพ่อแม่ของ ${row.toNickname}`
    : `${row.fromNickname} กับ ${row.toNickname}`;
}

export function formatRelationshipMeta(
  row: Pick<
    MemberRelationshipRowView,
    "kind" | "subtype" | "roleLabel" | "startedYear" | "endedYear"
  >,
): string {
  const meta = content.relationshipMeta;
  const parts: string[] = [];
  const kindPrefix = row.kind === "parent_child" ? meta.parentChildPrefix : meta.partnerPrefix;
  parts.push(`${kindPrefix}${content.subtypeLabels[row.subtype]}`);
  if (row.roleLabel) parts.push(`${meta.roleLabelPrefix}${row.roleLabel}`);
  if (row.kind === "partner") {
    if (row.startedYear !== null && row.endedYear !== null) {
      parts.push(
        `${meta.yearRangePrefix}${row.startedYear}${meta.yearRangeSeparator}${row.endedYear}`,
      );
    } else if (row.startedYear !== null) {
      parts.push(`${meta.startYearPrefix}${row.startedYear}`);
    } else if (row.endedYear !== null) {
      parts.push(`${meta.endYearPrefix}${row.endedYear}`);
    }
  }
  return parts.join(" · ");
}

export function formatRelationshipDeletedAt(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone,
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}
