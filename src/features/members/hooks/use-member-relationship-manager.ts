"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AtteeMascotState } from "@/components/mascot/mascot-state";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import type {
  MemberRelationshipCandidate,
  MemberRelationshipCouple,
  MemberRelationshipRowView,
} from "../types";
import {
  applyRelationshipDirection,
  buildCreateRelationshipIntents,
  buildCreateRelationshipPayloadFromIntent,
  buildRelationshipRowFromApi,
  buildUpdateRelationshipPayload,
  defaultRelationshipFormValues,
  hasRelationshipErrors,
  isRelationshipIntentSatisfied,
  mapRelationshipFieldErrors,
  mergeRelationshipRowUpdate,
  readRelationshipWarningCodes,
  RELATIONSHIP_ADD_ID_PREFIX,
  RELATIONSHIP_EDIT_ID_PREFIX,
  relationshipFieldId,
  relationshipRowToEditValues,
  validateRelationshipEditValues,
  validateRelationshipFormValues,
  type RelationshipDirection,
  type RelationshipEditFormErrors,
  type RelationshipEditFormValues,
  type RelationshipFormErrors,
  type RelationshipFormValues,
} from "../utils/member-relationship-form";
import { requestCreateRelationship } from "../utils/request-create-relationship";
import { requestDeleteRelationship } from "../utils/request-delete-relationship";
import { requestRestoreRelationship } from "../utils/request-restore-relationship";
import { requestUpdateRelationship } from "../utils/request-update-relationship";
import { recordTreeEdgeArrival } from "@/features/tree/utils/tree-edge-arrival";

export type MemberRelationshipManagerParams = {
  familyId: string;
  memberId: string;
  memberNickname: string;
  treeRevision: number;
  candidates: readonly MemberRelationshipCandidate[];
  couples: readonly MemberRelationshipCouple[];
  relationships: readonly MemberRelationshipRowView[];
  deletedRelationships: readonly MemberRelationshipRowView[];
  canRestore: boolean;
};

type RelationshipSnapshot = {
  treeRevision: number;
  relationships: readonly MemberRelationshipRowView[];
  deletedRelationships: readonly MemberRelationshipRowView[];
};

type PendingWarning =
  | { action: "add"; codes: string[] }
  | { action: "edit"; codes: string[] }
  | { action: "restore"; relationshipId: string; codes: string[] };

type EditState = {
  relationshipId: string;
  values: RelationshipEditFormValues;
};

type BusyAction = "add" | "edit" | "delete" | "restore";

const content = MEMBER_RELATIONSHIP_CONTENT;
const ADD_ID_PREFIX = RELATIONSHIP_ADD_ID_PREFIX;
const EDIT_ID_PREFIX = RELATIONSHIP_EDIT_ID_PREFIX;
const ERROR_FIELD_ORDER: ReadonlyArray<keyof RelationshipFormErrors> = [
  "relativeMemberId",
  "relativeCoupleId",
  "subtype",
  "roleLabel",
  "startedYear",
  "endedYear",
];

function pickEditErrors(errors: RelationshipFormErrors): RelationshipEditFormErrors {
  const picked: RelationshipEditFormErrors = {};
  if (errors.subtype) picked.subtype = errors.subtype;
  if (errors.roleLabel) picked.roleLabel = errors.roleLabel;
  if (errors.startedYear) picked.startedYear = errors.startedYear;
  if (errors.endedYear) picked.endedYear = errors.endedYear;
  return picked;
}

function focusFirstInvalidField(
  prefix: string,
  errors: RelationshipFormErrors | RelationshipEditFormErrors,
): void {
  if (typeof document === "undefined") return;
  const field = ERROR_FIELD_ORDER.find((entry) => {
    const message = (errors as RelationshipFormErrors)[entry];
    return Boolean(message);
  });
  if (!field) return;
  document.getElementById(relationshipFieldId(prefix, field))?.focus();
}

/**
 * Client state for profile relationship create/update/delete/restore. The
 * server stays authoritative for graph.manage permission, warnings, active
 * duplicates/cycles, and treeRevision conflicts. Lists update from successful
 * API responses while router.refresh re-syncs the server snapshot.
 */
export function useMemberRelationshipManager(params: MemberRelationshipManagerParams) {
  const {
    familyId,
    memberId,
    memberNickname,
    treeRevision,
    candidates,
    couples,
    relationships,
    deletedRelationships,
    canRestore,
  } = params;
  const router = useRouter();

  const [local, setLocal] = useState<RelationshipSnapshot>(() => ({
    treeRevision,
    relationships,
    deletedRelationships,
  }));
  // A successful mutation bumps treeRevision; keep the local snapshot until the
  // refreshed server props catch up to (or exceed) that revision. This avoids a
  // slower earlier refresh overwriting a newer local mutation.
  const view: RelationshipSnapshot =
    treeRevision >= local.treeRevision
      ? { treeRevision, relationships, deletedRelationships }
      : local;

  function commitSnapshot(next: RelationshipSnapshot): void {
    setLocal(next);
  }

  const [addOpen, setAddOpen] = useState(relationships.length === 0);
  const [addValues, setAddValues] = useState<RelationshipFormValues>(() =>
    defaultRelationshipFormValues(),
  );
  const [addErrors, setAddErrors] = useState<RelationshipFormErrors>({});
  const [editState, setEditState] = useState<EditState | null>(null);
  const [editErrors, setEditErrors] = useState<RelationshipEditFormErrors>({});
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<BusyAction | null>(null);
  const [pendingWarning, setPendingWarning] = useState<PendingWarning | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const busy = busyAction !== null || isRefreshing;
  const fieldsLocked = busy || pendingWarning !== null || conflict;

  function clearFeedback(): void {
    setErrorMessage(null);
    setConflict(false);
    setNotice(null);
  }

  function toggleAddForm(): void {
    clearFeedback();
    setPendingWarning(null);
    setAddErrors({});
    if (addOpen) {
      setAddOpen(false);
      setAddValues(defaultRelationshipFormValues());
    } else {
      setAddOpen(true);
    }
  }

  function updateAddField(patch: Partial<RelationshipFormValues>): void {
    setAddValues((current) => ({ ...current, ...patch }));
    setAddErrors({});
    clearFeedback();
    setPendingWarning(null);
  }

  function updateAddDirection(direction: RelationshipDirection): void {
    setAddValues((current) => applyRelationshipDirection(current, direction));
    setAddErrors({});
    clearFeedback();
    setPendingWarning(null);
  }

  function handleMutationError(
    target: BusyAction,
    error: ApiErrorPayload,
    relationshipId?: string,
  ): void {
    setBusyAction(null);
    setNotice(null);
    if (error.code === "CONFIRM_REQUIRED") {
      const codes = readRelationshipWarningCodes(error.details);
      if (codes.length === 0) {
        setErrorMessage(content.errors.warningMissingDetails);
        return;
      }
      if (target === "add") setPendingWarning({ action: "add", codes });
      else if (target === "edit") setPendingWarning({ action: "edit", codes });
      else if (target === "restore" && relationshipId) {
        setPendingWarning({ action: "restore", relationshipId, codes });
      } else setErrorMessage(content.errors.warningMissingDetails);
      return;
    }
    if (error.code === "REVISION_CONFLICT") {
      setConflict(true);
      setErrorMessage(content.errors.conflictDescription);
      return;
    }
    if (target === "add" || target === "edit") {
      const mapped = mapRelationshipFieldErrors(error.fieldErrors, {
        includeRelative: target === "add",
        relativeField:
          target === "add" && addValues.direction === "focus_is_child_of_couple"
            ? "relativeCoupleId"
            : "relativeMemberId",
      });
      if (target === "add") {
        setAddErrors(mapped.errors);
        if (mapped.hasUnmapped || !hasRelationshipErrors(mapped.errors)) {
          setErrorMessage(formatApiErrorNotice(error));
        }
      } else {
        const picked = pickEditErrors(mapped.errors);
        setEditErrors(picked);
        if (mapped.hasUnmapped || !hasRelationshipErrors(picked)) {
          setErrorMessage(formatApiErrorNotice(error));
        }
      }
      return;
    }
    setErrorMessage(formatApiErrorNotice(error));
  }

  async function submitAdd(confirmWarnings = false): Promise<void> {
    const errors = validateRelationshipFormValues({
      values: addValues,
      candidates,
      focusMemberId: memberId,
      couples,
      existingRelationships: view.relationships,
    });
    if (hasRelationshipErrors(errors)) {
      setAddErrors(errors);
      clearFeedback();
      setPendingWarning(null);
      focusFirstInvalidField(ADD_ID_PREFIX, errors);
      return;
    }
    const intents = buildCreateRelationshipIntents({
      focusMemberId: memberId,
      values: addValues,
      couples,
    });
    const pendingIntents = intents.filter(
      (intent) => !isRelationshipIntentSatisfied(intent, view.relationships),
    );
    if (pendingIntents.length === 0) {
      const targetField =
        addValues.direction === "focus_is_child_of_couple"
          ? "relativeCoupleId"
          : "relativeMemberId";
      setAddErrors({ [targetField]: content.validation.duplicate });
      clearFeedback();
      return;
    }
    setAddErrors({});
    clearFeedback();
    setPendingWarning(null);
    setBusyAction("add");
    let currentRevision = view.treeRevision;
    let currentRelationships = [...view.relationships];
    let confirmFirst = confirmWarnings;
    for (const intent of pendingIntents) {
      const result = await requestCreateRelationship({
        familyId,
        input: buildCreateRelationshipPayloadFromIntent({
          intent,
          expectedTreeRevision: currentRevision,
          confirmWarnings: confirmFirst,
        }),
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok) {
        handleMutationError("add", result.error);
        return;
      }
      currentRevision = result.data.treeRevision;
      recordTreeEdgeArrival({
        familyId,
        relationshipId: result.data.relationship.relationshipId,
        action: "added",
        treeRevision: result.data.treeRevision,
      });
      confirmFirst = false;
      const otherMemberId =
        intent.fromMemberId === memberId ? intent.toMemberId : intent.fromMemberId;
      const relative = candidates.find((candidate) => candidate.memberId === otherMemberId);
      const newRow = buildRelationshipRowFromApi({
        relationship: result.data.relationship,
        focusMemberId: memberId,
        focusNickname: memberNickname,
        relativeMemberId: otherMemberId,
        relativeNickname: relative?.nickname ?? "—",
      });
      currentRelationships = [...currentRelationships, newRow];
      commitSnapshot({
        treeRevision: currentRevision,
        relationships: currentRelationships,
        deletedRelationships: view.deletedRelationships,
      });
    }
    setBusyAction(null);
    setPendingWarning(null);
    setAddValues(defaultRelationshipFormValues());
    setAddOpen(false);
    setNotice(content.notices.addSuccess);
    router.refresh();
  }

  function startEdit(row: MemberRelationshipRowView): void {
    clearFeedback();
    setPendingWarning(null);
    setDeleteConfirmId(null);
    setEditErrors({});
    setEditState({
      relationshipId: row.relationshipId,
      values: relationshipRowToEditValues(row),
    });
  }

  function cancelEdit(): void {
    setEditState(null);
    setEditErrors({});
    setPendingWarning(null);
    clearFeedback();
  }

  function updateEditField(patch: Partial<RelationshipEditFormValues>): void {
    setEditState((current) =>
      current ? { ...current, values: { ...current.values, ...patch } } : current,
    );
    setEditErrors({});
    clearFeedback();
    setPendingWarning(null);
  }

  async function submitEdit(confirmWarnings = false): Promise<void> {
    if (!editState) return;
    const row = view.relationships.find(
      (entry) => entry.relationshipId === editState.relationshipId,
    );
    if (!row) {
      setErrorMessage(content.errors.conflictDescription);
      setConflict(true);
      setEditState(null);
      return;
    }
    const errors = validateRelationshipEditValues({ kind: row.kind, values: editState.values });
    if (hasRelationshipErrors(errors)) {
      setEditErrors(errors);
      clearFeedback();
      setPendingWarning(null);
      focusFirstInvalidField(EDIT_ID_PREFIX, errors);
      return;
    }
    setEditErrors({});
    clearFeedback();
    setPendingWarning(null);
    setBusyAction("edit");
    const result = await requestUpdateRelationship({
      familyId,
      relationshipId: row.relationshipId,
      input: buildUpdateRelationshipPayload({
        kind: row.kind,
        values: editState.values,
        expectedTreeRevision: view.treeRevision,
        confirmWarnings,
      }),
      idempotencyKey: crypto.randomUUID(),
    });
    if (result.ok) {
      const updatedRow = mergeRelationshipRowUpdate(row, result.data.relationship);
      commitSnapshot({
        treeRevision: result.data.treeRevision,
        relationships: view.relationships.map((entry) =>
          entry.relationshipId === row.relationshipId ? updatedRow : entry,
        ),
        deletedRelationships: view.deletedRelationships,
      });
      setBusyAction(null);
      setPendingWarning(null);
      setEditState(null);
      setEditErrors({});
      setNotice(content.notices.editSuccess);
      router.refresh();
      return;
    }
    handleMutationError("edit", result.error, row.relationshipId);
  }

  function requestDelete(relationshipId: string): void {
    clearFeedback();
    setPendingWarning(null);
    setEditState(null);
    setEditErrors({});
    setDeleteConfirmId(relationshipId);
  }

  function cancelDelete(): void {
    setDeleteConfirmId(null);
    clearFeedback();
  }

  async function confirmDelete(relationshipId: string): Promise<void> {
    const row = view.relationships.find((entry) => entry.relationshipId === relationshipId);
    if (!row) {
      setDeleteConfirmId(null);
      setErrorMessage(content.errors.conflictDescription);
      setConflict(true);
      return;
    }
    setBusyAction("delete");
    clearFeedback();
    setPendingWarning(null);
    const result = await requestDeleteRelationship({
      familyId,
      relationshipId,
      input: { expectedTreeRevision: view.treeRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (result.ok) {
      recordTreeEdgeArrival({
        familyId,
        relationshipId,
        action: "removed",
        treeRevision: result.data.treeRevision,
      });
      const nextDeleted = canRestore
        ? [
            { ...row, deletedAt: result.data.deletedAt },
            ...view.deletedRelationships.filter((entry) => entry.relationshipId !== relationshipId),
          ]
        : view.deletedRelationships;
      commitSnapshot({
        treeRevision: result.data.treeRevision,
        relationships: view.relationships.filter(
          (entry) => entry.relationshipId !== relationshipId,
        ),
        deletedRelationships: nextDeleted,
      });
      setBusyAction(null);
      setDeleteConfirmId(null);
      setNotice(content.notices.deleteSuccess);
      router.refresh();
      return;
    }
    setDeleteConfirmId(null);
    handleMutationError("delete", result.error, relationshipId);
  }

  async function submitRestore(relationshipId: string, confirmWarnings = false): Promise<void> {
    const row = view.deletedRelationships.find((entry) => entry.relationshipId === relationshipId);
    if (!row || !canRestore) return;
    clearFeedback();
    setPendingWarning(null);
    setBusyAction("restore");
    const result = await requestRestoreRelationship({
      familyId,
      relationshipId,
      input: {
        expectedTreeRevision: view.treeRevision,
        ...(confirmWarnings ? { confirmWarnings: true } : {}),
      },
      idempotencyKey: crypto.randomUUID(),
    });
    if (result.ok) {
      recordTreeEdgeArrival({
        familyId,
        relationshipId,
        action: "added",
        treeRevision: result.data.treeRevision,
      });
      const restored: MemberRelationshipRowView = { ...row, deletedAt: null };
      commitSnapshot({
        treeRevision: result.data.treeRevision,
        relationships: [
          ...view.relationships.filter((entry) => entry.relationshipId !== relationshipId),
          restored,
        ],
        deletedRelationships: view.deletedRelationships.filter(
          (entry) => entry.relationshipId !== relationshipId,
        ),
      });
      setBusyAction(null);
      setPendingWarning(null);
      setNotice(content.notices.restoreSuccess);
      router.refresh();
      return;
    }
    handleMutationError("restore", result.error, relationshipId);
  }

  function confirmPendingWarning(): void {
    const pending = pendingWarning;
    if (!pending) return;
    if (pending.action === "add") {
      void submitAdd(true);
      return;
    }
    if (pending.action === "edit") {
      void submitEdit(true);
      return;
    }
    void submitRestore(pending.relationshipId, true);
  }

  function cancelPendingWarning(): void {
    setPendingWarning(null);
  }

  function refreshLatest(): void {
    setConflict(false);
    setErrorMessage(null);
    startRefresh(() => {
      router.refresh();
    });
  }

  const mascotState: AtteeMascotState = busyAction
    ? "saving"
    : isRefreshing
      ? "searching"
      : conflict || errorMessage
        ? "error"
        : pendingWarning
          ? "searching"
          : notice
            ? "success"
            : "idle";

  return {
    relationships: view.relationships,
    deletedRelationships: view.deletedRelationships,
    addOpen,
    addValues,
    addErrors,
    toggleAddForm,
    updateAddField,
    updateAddDirection,
    submitAdd: () => {
      void submitAdd(false);
    },
    editState,
    editErrors,
    startEdit,
    cancelEdit,
    updateEditField,
    submitEdit: () => {
      void submitEdit(false);
    },
    deleteConfirmId,
    requestDelete,
    cancelDelete,
    confirmDelete: (relationshipId: string) => {
      void confirmDelete(relationshipId);
    },
    restoreRelationship: (relationshipId: string) => {
      void submitRestore(relationshipId, false);
    },
    pendingWarning,
    confirmPendingWarning,
    cancelPendingWarning,
    errorMessage,
    conflict,
    notice,
    busy,
    fieldsLocked,
    busyAction,
    isRefreshing,
    mascotState,
    refreshLatest,
  };
}
