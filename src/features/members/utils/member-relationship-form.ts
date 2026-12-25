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
  MemberRelationshipCouple,
  MemberRelationshipRowView,
  RelationshipApiView,
} from "../types";
import { parseYearDigits } from "./member-profile-form";

export type RelationshipDirection =
  "focus_is_child" | "focus_is_child_of_couple" | "focus_is_parent" | "partner";

export type RelationshipFormValues = {
  direction: RelationshipDirection;
  relativeMemberId: string;
  relativeCoupleId: string;
  subtype: RelationshipSubtype;
  roleLabel: string;
  startedYear: string;
  endedYear: string;
};

export type RelationshipFormField =
  "relativeMemberId" | "relativeCoupleId" | "subtype" | "roleLabel" | "startedYear" | "endedYear";

export type RelationshipFormErrors = Partial<Record<RelationshipFormField, string>>;

export type RelationshipEdgeRef = {
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
};

export type RelationshipCreateIntent = RelationshipEdgeRef & {
  subtype: RelationshipSubtype;
  roleLabel: string | null;
  startedYear?: number | null;
  endedYear?: number | null;
};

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
  rowId: string;
  label: string;
  edge: RelationshipEdgeRef;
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
export const INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER = "__new_member__";

export const RELATIONSHIP_FIELD_ID_SUFFIX: Record<RelationshipFormField | "direction", string> = {
  direction: "direction",
  relativeMemberId: "relative",
  relativeCoupleId: "couple",
  subtype: "subtype",
  roleLabel: "role-label",
  startedYear: "started-year",
  endedYear: "ended-year",
};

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
      value: "focus_is_child_of_couple",
      label: `${focusLabel} ${content.directionSuffix.focusIsChildOfCouple}`,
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
    relativeCoupleId: "",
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
  const isCouple = direction === "focus_is_child_of_couple";
  return {
    ...values,
    direction,
    relativeMemberId: isCouple ? "" : values.relativeMemberId,
    relativeCoupleId: isCouple ? values.relativeCoupleId : "",
    subtype: normalizeSubtypeForDirection(values.subtype, direction),
    ...(direction === "partner" ? {} : { startedYear: "", endedYear: "" }),
  };
}

export function formatRelationshipCandidateLabel(candidate: MemberRelationshipCandidate): string {
  const aliasPart = candidate.alias ? ` (${candidate.alias})` : "";
  return `${candidate.nickname}${aliasPart}`;
}

export function formatRelationshipCoupleLabel(couple: MemberRelationshipCouple): string {
  const [first, second] = couple.members;
  return `${formatRelationshipCandidateLabel(first)}${content.fields.coupleMemberSeparator}${formatRelationshipCandidateLabel(second)} (${content.subtypeLabels[couple.subtype]})`;
}

/** Compact Thai label for an initial relationship saved during member creation. */
export function formatInitialSavedRelationshipLabel(
  values: Pick<RelationshipFormValues, "direction" | "subtype">,
  relativeLabel: string,
): string {
  const focusLabel = content.initial.focusLabel;
  const subtype = content.subtypeLabels[values.subtype];
  const phrase =
    values.direction === "focus_is_child" || values.direction === "focus_is_child_of_couple"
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
  values: {
    direction: Exclude<RelationshipDirection, "focus_is_child_of_couple">;
    relativeMemberId: string;
  };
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

function classifyRelationshipEdgeConflict(
  candidate: RelationshipEdgeRef,
  existing: readonly RelationshipEdgeRef[],
): "none" | "same" | "reverse" {
  let hasSame = false;
  let hasReverse = false;
  for (const edge of existing) {
    if (edge.kind !== candidate.kind) continue;
    const sameDirection =
      edge.fromMemberId === candidate.fromMemberId && edge.toMemberId === candidate.toMemberId;
    const reverseDirection =
      edge.fromMemberId === candidate.toMemberId && edge.toMemberId === candidate.fromMemberId;
    if (candidate.kind === "partner") {
      if (sameDirection || reverseDirection) hasSame = true;
      continue;
    }
    if (sameDirection) hasSame = true;
    if (reverseDirection) hasReverse = true;
  }
  if (hasSame) return "same";
  if (hasReverse) return "reverse";
  return "none";
}

export function relationshipIntentEdge(
  intent: Pick<RelationshipCreateIntent, "kind" | "fromMemberId" | "toMemberId">,
): RelationshipEdgeRef {
  return {
    kind: intent.kind,
    fromMemberId: intent.fromMemberId,
    toMemberId: intent.toMemberId,
  };
}

export function relationshipEdgeKey(edge: RelationshipEdgeRef): string {
  return `${edge.kind}:${edge.fromMemberId}:${edge.toMemberId}`;
}

export function relationshipEdgesFromRows(
  rows: ReadonlyArray<Pick<MemberRelationshipRowView, "kind" | "fromMemberId" | "toMemberId">>,
): RelationshipEdgeRef[] {
  return rows.map((row) => ({
    kind: row.kind,
    fromMemberId: row.fromMemberId,
    toMemberId: row.toMemberId,
  }));
}

export function isRelationshipIntentSatisfied(
  intent: Pick<RelationshipCreateIntent, "kind" | "fromMemberId" | "toMemberId">,
  existingRelationships: ReadonlyArray<
    Pick<MemberRelationshipRowView, "kind" | "fromMemberId" | "toMemberId">
  >,
): boolean {
  return (
    classifyRelationshipEdgeConflict(
      relationshipIntentEdge(intent),
      relationshipEdgesFromRows(existingRelationships),
    ) === "same"
  );
}

/** Expands a form row into one relationship edge, or two edges for a parent couple. */
export function buildCreateRelationshipIntents(params: {
  focusMemberId: string;
  values: RelationshipFormValues;
  couples?: readonly MemberRelationshipCouple[];
}): RelationshipCreateIntent[] {
  const { focusMemberId, values, couples = [] } = params;
  const roleLabel = normalizeRoleLabel(values.roleLabel);
  if (values.direction === "focus_is_child_of_couple") {
    const couple = couples.find((entry) => entry.coupleId === values.relativeCoupleId);
    if (!couple) return [];
    return couple.members.map((member) => ({
      kind: "parent_child" as const,
      fromMemberId: member.memberId,
      toMemberId: focusMemberId,
      subtype: values.subtype,
      roleLabel,
    }));
  }
  const endpoints = resolveRelationshipEndpoints({
    focusMemberId,
    values: {
      direction: values.direction,
      relativeMemberId: values.relativeMemberId,
    },
  });
  const partnerYears = endpoints.kind === "partner" ? partnerYearsFromValues(values) : null;
  return [
    {
      kind: endpoints.kind,
      fromMemberId: endpoints.fromMemberId,
      toMemberId: endpoints.toMemberId,
      subtype: values.subtype,
      roleLabel,
      ...(partnerYears ?? {}),
    },
  ];
}

export function buildCreateRelationshipPayloadFromIntent(params: {
  intent: RelationshipCreateIntent;
  expectedTreeRevision: number;
  confirmWarnings?: boolean;
}): CreateRelationshipInput {
  const { intent, expectedTreeRevision, confirmWarnings = false } = params;
  return {
    ...intent,
    ...(confirmWarnings ? { confirmWarnings: true } : {}),
    expectedTreeRevision,
  };
}

/** Builds a create-relationship POST body for single-target form values. */
export function buildCreateRelationshipPayload(params: {
  focusMemberId: string;
  values: RelationshipFormValues;
  expectedTreeRevision: number;
  confirmWarnings?: boolean;
  couples?: readonly MemberRelationshipCouple[];
}): CreateRelationshipInput {
  const intents = buildCreateRelationshipIntents({
    focusMemberId: params.focusMemberId,
    values: params.values,
    couples: params.couples,
  });
  if (intents.length !== 1 || !intents[0]) {
    throw new RangeError("Use buildCreateRelationshipIntents for couple parent targets");
  }
  return buildCreateRelationshipPayloadFromIntent({
    intent: intents[0],
    expectedTreeRevision: params.expectedTreeRevision,
    confirmWarnings: params.confirmWarnings,
  });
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

type RelationshipTargetField = "relativeMemberId" | "relativeCoupleId";

/** Client validation for the add-relationship form; mirrors server shape rules. */
export function validateRelationshipFormValues(params: {
  values: RelationshipFormValues;
  candidates: readonly MemberRelationshipCandidate[];
  focusMemberId: string;
  couples?: readonly MemberRelationshipCouple[];
  existingRelationships?: ReadonlyArray<
    Pick<MemberRelationshipRowView, "kind" | "fromMemberId" | "toMemberId">
  >;
}): RelationshipFormErrors {
  const { values, candidates, focusMemberId, couples = [], existingRelationships = [] } = params;
  const errors: RelationshipFormErrors = {};
  const kind = relationshipKindForDirection(values.direction);
  const candidateIds = new Set(candidates.map((candidate) => candidate.memberId));
  const isCouple = values.direction === "focus_is_child_of_couple";
  const targetField: RelationshipTargetField = isCouple ? "relativeCoupleId" : "relativeMemberId";
  if (isCouple) {
    const couple = couples.find((entry) => entry.coupleId === values.relativeCoupleId);
    if (!values.relativeCoupleId) {
      errors.relativeCoupleId = validation.coupleRequired;
    } else if (
      !couple ||
      couple.members.some(
        (member) => member.memberId === focusMemberId || !candidateIds.has(member.memberId),
      )
    ) {
      errors.relativeCoupleId = validation.coupleInvalid;
    }
  } else if (!values.relativeMemberId) {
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
  if (!hasRelationshipErrors(errors)) {
    const intents = buildCreateRelationshipIntents({ focusMemberId, values, couples });
    const existingEdges = relationshipEdgesFromRows(existingRelationships);
    let hasReverse = false;
    let unsatisfied = 0;
    for (const intent of intents) {
      const conflict = classifyRelationshipEdgeConflict(
        relationshipIntentEdge(intent),
        existingEdges,
      );
      if (conflict === "reverse") {
        hasReverse = true;
        break;
      }
      if (conflict === "none") unsatisfied += 1;
    }
    if (hasReverse) {
      errors[targetField] = validation.reverseParentCycle;
    } else if (intents.length > 0 && unsatisfied === 0) {
      errors[targetField] = validation.duplicate;
    }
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

const RELATIONSHIP_FORM_FIELD_ORDER: readonly RelationshipFormField[] = [
  "relativeMemberId",
  "relativeCoupleId",
  "subtype",
  "roleLabel",
  "startedYear",
  "endedYear",
];

/**
 * Validates pending initial-relationship rows. A parent-couple row expands to
 * two parent-child edges; saved edges from the same row are treated as already
 * satisfied (partial retry), while duplicate/reversed edges in other rows fail.
 */
export function validateInitialRelationships(params: {
  rows: readonly InitialRelationshipRow[];
  candidates: readonly MemberRelationshipCandidate[];
  couples?: readonly MemberRelationshipCouple[];
  saved?: readonly InitialRelationshipSaved[];
}): InitialRelationshipsValidation {
  const { rows, candidates, couples = [], saved = [] } = params;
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
  const seenEdges: RelationshipEdgeRef[] = [];
  let firstInvalid: { rowId: string; field: RelationshipFormField } | null = null;

  for (const row of rows) {
    const errors = validateRelationshipFormValues({
      values: row.values,
      candidates,
      focusMemberId: INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
      couples,
      existingRelationships: [],
    });
    const isCouple = row.values.direction === "focus_is_child_of_couple";
    const targetField: RelationshipTargetField = isCouple ? "relativeCoupleId" : "relativeMemberId";
    if (!hasRelationshipErrors(errors)) {
      const intents = buildCreateRelationshipIntents({
        focusMemberId: INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
        values: row.values,
        couples,
      });
      const rowEdges = intents.map(relationshipIntentEdge);
      let duplicateMessage: string | null = null;
      for (const edge of rowEdges) {
        for (const savedEntry of saved) {
          const conflict = classifyRelationshipEdgeConflict(edge, [savedEntry.edge]);
          if (conflict === "same" && savedEntry.rowId !== row.rowId) {
            duplicateMessage = validation.duplicate;
            break;
          }
          if (conflict === "reverse") {
            duplicateMessage = validation.reverseParentCycle;
            break;
          }
        }
        if (duplicateMessage) break;
        const conflict = classifyRelationshipEdgeConflict(edge, seenEdges);
        if (conflict === "same") {
          duplicateMessage = validation.duplicate;
          break;
        }
        if (conflict === "reverse") {
          duplicateMessage = validation.reverseParentCycle;
          break;
        }
      }
      if (duplicateMessage) errors[targetField] = duplicateMessage;
      seenEdges.push(...rowEdges);
    }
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
  options: {
    includeRelative?: boolean;
    relativeField?: RelationshipTargetField;
  } = {},
): { errors: RelationshipFormErrors; hasUnmapped: boolean } {
  const { includeRelative = true, relativeField = "relativeMemberId" } = options;
  const errors: RelationshipFormErrors = {};
  let hasUnmapped = false;
  for (const fieldError of fieldErrors ?? []) {
    if (fieldError.field === "toMemberId" || fieldError.field === "fromMemberId") {
      if (includeRelative) {
        errors[relativeField] =
          relativeField === "relativeCoupleId"
            ? validation.coupleInvalid
            : validation.relativeInvalid;
      } else {
        hasUnmapped = true;
      }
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
