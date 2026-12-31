"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { AtteeMascotState } from "@/components/mascot/mascot-state";
import { MEMBER_LIFE_STATUSES, type MemberLifeStatus } from "@/domain/constants/members";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import { MEMBER_LIFE_STATUS_PRESENTATION } from "../constants/member-display";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import { useMemberCreateImageUploads } from "./use-member-create-image-uploads";
import { useMemberProfileDraft } from "./use-member-profile-draft";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import { memberProfileFormSchema } from "../schemas/member-profile-form-schema";
import type {
  MemberProfileApiView,
  MemberRelationshipCandidate,
  MemberRelationshipCouple,
} from "../types";
import {
  applyRelationshipDirection,
  buildCreateRelationshipIntents,
  buildCreateRelationshipPayloadFromIntent,
  createInitialRelationshipRow,
  formatInitialSavedRelationshipLabel,
  formatRelationshipCandidateLabel,
  INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
  mapRelationshipFieldErrors,
  readRelationshipWarningCodes,
  relationshipEdgeKey,
  relationshipFieldId,
  relationshipIntentEdge,
  validateInitialRelationships,
  type InitialRelationshipRow,
  type InitialRelationshipSaved,
  type InitialRelationshipsValidation,
  type RelationshipCreateIntent,
  type RelationshipDirection,
  type RelationshipEdgeRef,
  type RelationshipFormErrors,
  type RelationshipFormValues,
} from "../utils/member-relationship-form";
import {
  buildCreateMemberPayload,
  buildLatestMemberSummary,
  buildUpdateMemberProfilePayload,
  memberProfileToFormValues,
  resolveMemberFieldError,
  type MemberProfileFormValues,
  type MemberProfileSummaryItem,
} from "../utils/member-profile-form";
import {
  buildMemberProfileDraftStorageKey,
  hasRelationshipRowsContent,
  nextInitialRowNumberAfter,
} from "../utils/member-profile-draft";
import { readConflictLatestMember } from "../utils/read-conflict-latest-member";
import { requestCreateMember } from "../utils/request-create-member";
import { recordTreeEdgeArrival } from "@/features/tree/utils/tree-edge-arrival";
import { recordTreeMemberArrival } from "@/features/tree/utils/tree-member-arrival";
import { requestCreateRelationship } from "../utils/request-create-relationship";
import { requestFamilyTreeRevision } from "../utils/request-family-tree-revision";
import { requestUpdateMemberProfile } from "../utils/request-update-member-profile";

const LIFE_STATUS_FORM_OPTIONS: ReadonlyArray<{ value: MemberLifeStatus; label: string }> =
  MEMBER_LIFE_STATUSES.map((value) => ({
    value,
    label: MEMBER_LIFE_STATUS_PRESENTATION[value].label,
  }));

export type UseMemberProfileFormParams = {
  mode: "create" | "edit";
  familyId: string;
  memberId?: string;
  viewerUserId: string;
  initialValues: MemberProfileFormValues;
  profileRevision?: number;
  relationshipCandidates?: readonly MemberRelationshipCandidate[];
  relationshipCouples?: readonly MemberRelationshipCouple[];
};

type CreatedMemberState = {
  memberId: string;
  treeRevision: number;
};

type InitialWarningState = {
  rowId: string;
  codes: string[];
};

type InitialRelationshipOperation = {
  row: InitialRelationshipRow;
  intent: RelationshipCreateIntent;
  normalizedEdge: RelationshipEdgeRef;
  operationKey: string;
  relativeLabel: string;
};

function withoutRowKey<T>(map: Record<string, T>, rowId: string): Record<string, T> {
  if (!(rowId in map)) return map;
  const next = { ...map };
  delete next[rowId];
  return next;
}

function focusFirstInvalidRelationship(
  firstInvalid: { rowId: string; field: keyof RelationshipFormErrors } | null,
): void {
  if (!firstInvalid || typeof document === "undefined") return;
  const id = relationshipFieldId(`initial-relationship-${firstInvalid.rowId}`, firstInvalid.field);
  document.getElementById(id)?.focus();
}

/**
 * Real member create/edit form state. Client validation mirrors the server
 * schema; the server stays authoritative for permissions, duplicate nickname
 * confirmation, revision conflicts, and profile revision bumps. In create mode
 * the member is created first, then required initial relationships are saved
 * sequentially with fresh tree revisions; partial failures stay on the form
 * without ever re-creating the member.
 */
export function useMemberProfileForm(params: UseMemberProfileFormParams) {
  const {
    mode,
    familyId,
    memberId,
    viewerUserId,
    initialValues,
    profileRevision = 1,
    relationshipCandidates = [],
    relationshipCouples = [],
  } = params;
  const router = useRouter();
  const [expectedRevision, setExpectedRevision] = useState(profileRevision);
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [conflictLatest, setConflictLatest] = useState<MemberProfileApiView | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const createImages = useMemberCreateImageUploads({
    familyId,
    onSelectionChange: () => setSubmitError(null),
  });
  const [phase, setPhase] = useState<"idle" | "success">("idle");
  const [createdMember, setCreatedMember] = useState<CreatedMemberState | null>(null);
  const [initialRows, setInitialRows] = useState<InitialRelationshipRow[]>(() =>
    relationshipCandidates.length > 0 ? [createInitialRelationshipRow("1")] : [],
  );
  const [initialErrors, setInitialErrors] = useState<Record<string, RelationshipFormErrors>>({});
  const [initialFormError, setInitialFormError] = useState<string | null>(null);
  const [savedRelationships, setSavedRelationships] = useState<InitialRelationshipSaved[]>([]);
  const [initialWarning, setInitialWarning] = useState<InitialWarningState | null>(null);
  const [relationshipBusy, setRelationshipBusy] = useState(false);
  const nextRowNumberRef = useRef(2);
  const initialRowsRef = useRef(initialRows);

  useEffect(() => {
    initialRowsRef.current = initialRows;
  }, [initialRows]);

  const form = useForm<MemberProfileFormValues>({
    resolver: zodResolver(memberProfileFormSchema),
    defaultValues: initialValues,
  });
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    clearErrors,
    watch,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = form;

  const profileDraft = useMemberProfileDraft({
    storageKey: buildMemberProfileDraftStorageKey({
      familyId,
      mode,
      memberId,
      userId: viewerUserId,
    }),
    mode,
    form: { watch, getValues, reset },
    isDirty,
    enabled: mode === "create" ? createdMember === null : phase !== "success",
    mediaIds: mode === "create" ? createImages.libraryMediaIds : null,
    relationshipRows: mode === "create" ? initialRows : [],
    onRestoreMediaIds: (mediaIds) => createImages.restoreLibraryMediaIds(mediaIds),
    onRestoreRelationshipRows: (rows) => {
      setInitialRows(rows);
      setInitialErrors({});
      setInitialFormError(null);
      setSavedRelationships([]);
      setInitialWarning(null);
      setSubmitError(null);
      nextRowNumberRef.current = nextInitialRowNumberAfter(rows);
    },
  });

  const birthMode = useWatch({
    control,
    name: "birthMode",
    defaultValue: initialValues.birthMode,
  });
  const watchedBirthYear = useWatch({
    control,
    name: "birthYear",
    defaultValue: initialValues.birthYear,
  });
  const watchedBirthMonth = useWatch({
    control,
    name: "birthMonth",
    defaultValue: initialValues.birthMonth,
  });

  const nicknameField = register("nickname", {
    onChange: () => {
      setDuplicateWarning(false);
    },
  });

  function applyApiError(error: ApiErrorPayload): void {
    let mappedFieldErrors = 0;
    let unmappedFieldErrors = false;
    for (const fieldError of error.fieldErrors ?? []) {
      if (
        fieldError.field === "mediaId" ||
        fieldError.field === "portraitMediaId" ||
        fieldError.field === "cardImageMediaId"
      ) {
        setSubmitError(MEMBER_MANAGEMENT_CONTENT.createImages.invalidSelectionMessage);
        mappedFieldErrors += 1;
        continue;
      }
      const resolved = resolveMemberFieldError(fieldError.field, fieldError.code);
      if (resolved) {
        setError(resolved.field, { type: "server", message: resolved.message });
        mappedFieldErrors += 1;
      } else {
        unmappedFieldErrors = true;
      }
    }
    if (mappedFieldErrors === 0 || unmappedFieldErrors) {
      setSubmitError(formatApiErrorNotice(error));
    }
  }

  function validateCurrentInitialRelationships(): InitialRelationshipsValidation {
    const validation = validateInitialRelationships({
      rows: initialRows,
      candidates: relationshipCandidates,
      couples: relationshipCouples,
      saved: savedRelationships,
    });
    if (!validation.ok) {
      setInitialErrors(validation.errorsByRow);
      setInitialFormError(validation.formError);
      setSubmitError(validation.formError ?? MEMBER_RELATIONSHIP_CONTENT.validation.summary);
      setInitialWarning(null);
      focusFirstInvalidRelationship(validation.firstInvalid);
      return validation;
    }
    setInitialErrors({});
    setInitialFormError(null);
    return validation;
  }

  function candidateLabel(memberIdValue: string): string {
    const candidate = relationshipCandidates.find((entry) => entry.memberId === memberIdValue);
    return candidate ? formatRelationshipCandidateLabel(candidate) : memberIdValue;
  }

  async function continueAfterCreateImages(created: CreatedMemberState): Promise<void> {
    setRelationshipBusy(true);
    try {
      await runInitialRelationshipSequence({
        created,
        startingRows: relationshipCandidates.length > 0 ? initialRowsRef.current : [],
      });
    } finally {
      setRelationshipBusy(false);
    }
  }

  async function runInitialRelationshipSequence(params: {
    created: CreatedMemberState;
    startingRows: readonly InitialRelationshipRow[];
    confirmWarningRowId?: string | null;
  }): Promise<void> {
    let currentRevision = params.created.treeRevision;
    let saved = [...savedRelationships];
    let confirmRowId = params.confirmWarningRowId ?? null;
    const profilePath = `/families/${encodeURIComponent(familyId)}/members/${encodeURIComponent(params.created.memberId)}`;

    const completedOperationKeys = new Set(
      saved.map((entry) => `${entry.rowId}|${relationshipEdgeKey(entry.edge)}`),
    );
    const rowRemainingCounts = new Map<string, number>();
    const operations: InitialRelationshipOperation[] = [];
    for (const row of params.startingRows) {
      const actualIntents = buildCreateRelationshipIntents({
        focusMemberId: params.created.memberId,
        values: row.values,
        couples: relationshipCouples,
      });
      const normalizedIntents = buildCreateRelationshipIntents({
        focusMemberId: INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
        values: row.values,
        couples: relationshipCouples,
      });
      let remaining = 0;
      actualIntents.forEach((intent, index) => {
        const normalizedIntent = normalizedIntents[index];
        if (!normalizedIntent) return;
        const normalizedEdge = relationshipIntentEdge(normalizedIntent);
        const operationKey = `${row.rowId}|${relationshipEdgeKey(normalizedEdge)}`;
        if (completedOperationKeys.has(operationKey)) return;
        const otherId =
          intent.fromMemberId === params.created.memberId ? intent.toMemberId : intent.fromMemberId;
        operations.push({
          row,
          intent,
          normalizedEdge,
          operationKey,
          relativeLabel: candidateLabel(otherId),
        });
        remaining += 1;
      });
      if (remaining > 0) rowRemainingCounts.set(row.rowId, remaining);
    }
    let pendingRows = params.startingRows.filter((row) => rowRemainingCounts.has(row.rowId));
    if (pendingRows.length !== params.startingRows.length) {
      setInitialRows(pendingRows);
    }

    for (const operation of operations) {
      const confirmWarnings = confirmRowId === operation.row.rowId;
      const result = await requestCreateRelationship({
        familyId,
        input: buildCreateRelationshipPayloadFromIntent({
          intent: operation.intent,
          expectedTreeRevision: currentRevision,
          confirmWarnings,
        }),
        idempotencyKey: crypto.randomUUID(),
      });
      if (result.ok) {
        if (confirmWarnings) confirmRowId = null;
        currentRevision = result.data.treeRevision;
        recordTreeEdgeArrival({
          familyId,
          relationshipId: result.data.relationship.relationshipId,
          action: "added",
          treeRevision: result.data.treeRevision,
        });
        saved = [
          ...saved,
          {
            key: operation.operationKey,
            rowId: operation.row.rowId,
            label: formatInitialSavedRelationshipLabel(
              operation.row.values,
              operation.relativeLabel,
            ),
            edge: operation.normalizedEdge,
          },
        ];
        const remaining = (rowRemainingCounts.get(operation.row.rowId) ?? 1) - 1;
        rowRemainingCounts.set(operation.row.rowId, remaining);
        if (remaining === 0) {
          pendingRows = pendingRows.filter((entry) => entry.rowId !== operation.row.rowId);
        }
        setCreatedMember({
          memberId: params.created.memberId,
          treeRevision: currentRevision,
        });
        setSavedRelationships(saved);
        setInitialRows(pendingRows);
        setInitialErrors((current) => withoutRowKey(current, operation.row.rowId));
        setInitialFormError(null);
        setInitialWarning(null);
        continue;
      }

      if (result.error.code === "CONFIRM_REQUIRED") {
        setInitialWarning({
          rowId: operation.row.rowId,
          codes: readRelationshipWarningCodes(result.error.details),
        });
        setSubmitError(null);
        setPhase("idle");
        return;
      }

      if (result.error.code === "REVISION_CONFLICT") {
        const latest = await requestFamilyTreeRevision(familyId);
        if (latest.ok) {
          currentRevision = latest.data.treeRevision;
          setCreatedMember({
            memberId: params.created.memberId,
            treeRevision: currentRevision,
          });
          setSubmitError(MEMBER_RELATIONSHIP_CONTENT.notices.treeUpdatedAfterConflict);
        } else {
          setSubmitError(formatApiErrorNotice(result.error));
        }
        setInitialWarning(null);
        setPhase("idle");
        return;
      }

      const isCoupleRow = operation.row.values.direction === "focus_is_child_of_couple";
      const mapped = mapRelationshipFieldErrors(result.error.fieldErrors, {
        relativeField: isCoupleRow ? "relativeCoupleId" : "relativeMemberId",
      });
      setInitialErrors((current) => ({ ...current, [operation.row.rowId]: mapped.errors }));
      setSubmitError(
        mapped.hasUnmapped || Object.keys(mapped.errors).length === 0
          ? `${MEMBER_RELATIONSHIP_CONTENT.errors.relationRowFailedPrefix}${operation.relativeLabel}${MEMBER_RELATIONSHIP_CONTENT.errors.relationRowFailedSuffix}${formatApiErrorNotice(result.error)}`
          : `${MEMBER_RELATIONSHIP_CONTENT.errors.validationTitle}: ${operation.relativeLabel}`,
      );
      setInitialWarning(null);
      setPhase("idle");
      return;
    }

    setCreatedMember({
      memberId: params.created.memberId,
      treeRevision: currentRevision,
    });
    setSavedRelationships(saved);
    setInitialRows([]);
    setInitialErrors({});
    setInitialFormError(null);
    setInitialWarning(null);
    setPhase("success");
    recordTreeMemberArrival({
      familyId,
      memberId: params.created.memberId,
      treeRevision: currentRevision,
    });
    router.push(`${profilePath}?profileCreated=1`);
    router.refresh();
  }

  async function submitValues(
    values: MemberProfileFormValues,
    confirmDuplicateNickname: boolean,
  ): Promise<void> {
    setSubmitError(null);
    setConflictLatest(null);
    setInitialWarning(null);
    setPhase("idle");
    clearErrors();

    if (mode === "create") {
      if (createdMember) {
        if (createImages.blocksRelationships) return;
        const validation = validateCurrentInitialRelationships();
        if (!validation.ok) return;
        setRelationshipBusy(true);
        try {
          await runInitialRelationshipSequence({
            created: createdMember,
            startingRows: initialRows,
          });
        } finally {
          setRelationshipBusy(false);
        }
        return;
      }

      const validation = validateCurrentInitialRelationships();
      if (!validation.ok) return;
      if (createImages.hasPendingUploads && !createImages.consentAttestation) {
        createImages.flagConsentRequired();
        setSubmitError(MEMBER_IMAGE_CONTENT.consentRequired);
        return;
      }

      setDuplicateWarning(false);
      const result = await requestCreateMember({
        familyId,
        input: buildCreateMemberPayload(values, confirmDuplicateNickname, {
          portraitMediaId: createImages.libraryMediaIds.portrait,
          cardImageMediaId: createImages.libraryMediaIds.cardImage,
        }),
      });
      if (result.ok) {
        setDuplicateWarning(false);
        const created: CreatedMemberState = {
          memberId: result.data.memberId,
          treeRevision: result.data.treeRevision,
        };
        setCreatedMember(created);
        profileDraft.clearStoredDraft();
        const pendingUploadsStarted = createImages.startAfterCreate({
          memberId: created.memberId,
          initialProfileRevision: result.data.profileRevision,
          onCompleted: () => {
            void continueAfterCreateImages(created);
          },
        });
        if (!pendingUploadsStarted) {
          await continueAfterCreateImages(created);
        }
        return;
      }
      if (result.error.code === "DUPLICATE_NICKNAME_CONFIRM_REQUIRED") {
        setDuplicateWarning(true);
        return;
      }
      applyApiError(result.error);
      return;
    }

    if (!memberId) {
      setSubmitError(MEMBER_MANAGEMENT_CONTENT.validation.invalidField);
      return;
    }
    const result = await requestUpdateMemberProfile({
      familyId,
      memberId,
      input: buildUpdateMemberProfilePayload(values, expectedRevision),
    });
    if (result.ok) {
      setPhase("success");
      profileDraft.clearStoredDraft();
      router.push(
        `/families/${encodeURIComponent(familyId)}/members/${encodeURIComponent(memberId)}?profileSaved=1`,
      );
      router.refresh();
      return;
    }
    if (result.error.code === "REVISION_CONFLICT") {
      const latest = readConflictLatestMember(result.error.details);
      if (latest) {
        setExpectedRevision(latest.profileRevision);
        setConflictLatest(latest);
        return;
      }
    }
    applyApiError(result.error);
  }

  const submitProfile = handleSubmit((values) => submitValues(values, false));
  const confirmDuplicateSubmit = handleSubmit((values) => submitValues(values, true));
  const overwriteConflictSubmit = handleSubmit((values) => submitValues(values, false));

  function submit(event?: FormEvent<HTMLFormElement>): void {
    if (createdMember) {
      event?.preventDefault();
      if (createImages.blocksRelationships) return;
      void retryInitialRelationships();
      return;
    }
    void submitProfile(event);
  }

  async function retryInitialRelationships(): Promise<void> {
    if (!createdMember || createImages.blocksRelationships) return;
    setSubmitError(null);
    const validation = validateCurrentInitialRelationships();
    if (!validation.ok) return;
    setRelationshipBusy(true);
    try {
      await runInitialRelationshipSequence({
        created: createdMember,
        startingRows: initialRows,
      });
    } finally {
      setRelationshipBusy(false);
    }
  }

  async function confirmInitialWarning(): Promise<void> {
    if (!createdMember || !initialWarning || createImages.blocksRelationships) return;
    const warningRowId = initialWarning.rowId;
    setRelationshipBusy(true);
    setSubmitError(null);
    try {
      await runInitialRelationshipSequence({
        created: createdMember,
        startingRows: initialRows,
        confirmWarningRowId: warningRowId,
      });
    } finally {
      setRelationshipBusy(false);
    }
  }

  function cancelInitialWarning(): void {
    setInitialWarning(null);
  }

  function addInitialRow(): void {
    const rowId = String(nextRowNumberRef.current);
    nextRowNumberRef.current += 1;
    setInitialRows((current) => [...current, createInitialRelationshipRow(rowId)]);
    setInitialWarning(null);
    setInitialFormError(null);
    setSubmitError(null);
  }

  function removeInitialRow(rowId: string): void {
    const canRemove = initialRows.length > 1 || savedRelationships.length > 0;
    if (!canRemove) return;
    setInitialRows((current) => current.filter((row) => row.rowId !== rowId));
    setInitialErrors((current) => withoutRowKey(current, rowId));
    setInitialFormError(null);
    setInitialWarning(null);
  }

  function changeInitialRow(rowId: string, patch: Partial<RelationshipFormValues>): void {
    if (savedRelationships.some((entry) => entry.rowId === rowId)) return;
    setInitialRows((current) =>
      current.map((row) =>
        row.rowId === rowId ? { ...row, values: { ...row.values, ...patch } } : row,
      ),
    );
    setInitialErrors((current) => withoutRowKey(current, rowId));
    setInitialFormError(null);
    setSubmitError(null);
  }

  function changeInitialRowDirection(rowId: string, direction: RelationshipDirection): void {
    if (savedRelationships.some((entry) => entry.rowId === rowId)) return;
    setInitialRows((current) =>
      current.map((row) =>
        row.rowId === rowId
          ? { ...row, values: applyRelationshipDirection(row.values, direction) }
          : row,
      ),
    );
    setInitialErrors((current) => withoutRowKey(current, rowId));
    setInitialFormError(null);
    setSubmitError(null);
  }

  function adoptLatest(): void {
    if (!conflictLatest) return;
    setExpectedRevision(conflictLatest.profileRevision);
    reset(memberProfileToFormValues(conflictLatest));
    clearErrors();
    setConflictLatest(null);
    setSubmitError(null);
  }

  function discardRestoredDraft(): void {
    profileDraft.clearStoredDraft();
    reset(initialValues);
    clearErrors();
    setSubmitError(null);
    setDuplicateWarning(false);
    setConflictLatest(null);
    setPhase("idle");
    createImages.clearSelections();
    setInitialRows(relationshipCandidates.length > 0 ? [createInitialRelationshipRow("1")] : []);
    setInitialErrors({});
    setInitialFormError(null);
    setSavedRelationships([]);
    setInitialWarning(null);
    nextRowNumberRef.current = 2;
  }

  const conflictSummary: MemberProfileSummaryItem[] = conflictLatest
    ? buildLatestMemberSummary(conflictLatest)
    : [];

  const relationshipRowsPending = mode === "create" && hasRelationshipRowsContent(initialRows);
  const hasUnsavedChanges =
    phase !== "success" &&
    (isDirty ||
      profileDraft.restoredAt !== null ||
      (mode === "create" &&
        (createImages.hasAnySelection || relationshipRowsPending || createdMember !== null)));

  const busy = isSubmitting || relationshipBusy || createImages.blocksRelationships;
  const mascotState: AtteeMascotState =
    createImages.uploadPhase === "error"
      ? "error"
      : createImages.uploadPhase === "duplicate"
        ? "searching"
        : busy
          ? "saving"
          : phase === "success"
            ? "success"
            : conflictLatest || submitError
              ? "error"
              : initialWarning || duplicateWarning
                ? "searching"
                : "idle";

  return {
    control,
    register,
    trigger: form.trigger,
    nicknameField,
    errors,
    isSubmitting: busy,
    isDirty,
    birthMode,
    watchedBirthYear,
    watchedBirthMonth,
    lifeStatusOptions: LIFE_STATUS_FORM_OPTIONS,
    submit,
    confirmDuplicateSubmit,
    overwriteConflictSubmit,
    duplicateWarning,
    conflictLatest,
    conflictSummary,
    submitError,
    adoptLatest,
    mascotState,
    createdMember,
    initialRows,
    initialErrors,
    initialFormError,
    savedRelationships,
    initialWarning,
    addInitialRow,
    removeInitialRow,
    changeInitialRow,
    changeInitialRowDirection,
    retryInitialRelationships,
    confirmInitialWarning,
    cancelInitialWarning,
    createImages,
    draft: {
      restoredAt: profileDraft.restoredAt,
      hasDraft: profileDraft.hasDraft,
      discard: discardRestoredDraft,
    },
    hasUnsavedChanges,
  };
}
