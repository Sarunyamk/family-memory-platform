"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ACCESS_OVERRIDE_PAGE_SIZE } from "../constants/access-content";
import type {
  AccessMember,
  CapabilityOverrideInput,
  CapabilityOverridePageInfo,
  CapabilityOverrideView,
  DeleteCapabilityOverrideResult,
  SetCapabilityOverrideResult,
  UpdateMemberRolesResult,
} from "../types";
import type { EditableFamilyRole } from "../utils/resolve-primary-family-role";
import { requestDeleteCapabilityOverride } from "../utils/request-delete-capability-override";
import { requestAddFamilyOwner } from "../utils/request-add-family-owner";
import { requestListCapabilityOverrides } from "../utils/request-list-capability-overrides";
import { requestRemoveFamilyOwner } from "../utils/request-remove-family-owner";
import { requestSetCapabilityOverride } from "../utils/request-set-capability-override";
import { requestUpdateMemberRoles } from "../utils/request-update-member-roles";

function upsertOverride(
  overrides: readonly CapabilityOverrideView[],
  updated: CapabilityOverrideView,
): CapabilityOverrideView[] {
  const exists = overrides.some((override) => override.overrideId === updated.overrideId);
  if (!exists) return [updated, ...overrides];
  return overrides.map((override) =>
    override.overrideId === updated.overrideId ? updated : override,
  );
}

function appendOverrides(
  overrides: readonly CapabilityOverrideView[],
  incoming: readonly CapabilityOverrideView[],
): CapabilityOverrideView[] {
  const seen = new Set(overrides.map((override) => override.overrideId));
  return [...overrides, ...incoming.filter((override) => !seen.has(override.overrideId))];
}

export function useAccessExplorer(params: {
  familyId: string;
  initialMembers: readonly AccessMember[];
  initialOverrides: readonly CapabilityOverrideView[];
  initialPageInfo: CapabilityOverridePageInfo;
  initialRevision: number;
}) {
  const { familyId, initialMembers, initialOverrides, initialPageInfo, initialRevision } = params;
  const [members, setMembers] = useState<readonly AccessMember[]>(initialMembers);
  const [overrides, setOverrides] = useState<readonly CapabilityOverrideView[]>(initialOverrides);
  const [pageInfo, setPageInfo] = useState<CapabilityOverridePageInfo>(initialPageInfo);
  const [authorizationRevision, setAuthorizationRevision] = useState(initialRevision);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  async function updateMemberRole(
    userId: string,
    roles: readonly EditableFamilyRole[],
    expectedRevision: number,
  ): Promise<ApiEnvelope<UpdateMemberRolesResult>> {
    const envelope = await requestUpdateMemberRoles({
      familyId,
      userId,
      roles,
      expectedAuthorizationRevision: expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setMembers((current) =>
        current.map((member) =>
          member.userId === userId ? { ...member, roles: envelope.data.roles } : member,
        ),
      );
      setAuthorizationRevision(envelope.data.authorizationRevision);
    }
    return envelope;
  }

  async function addFamilyOwner(
    userId: string,
    expectedRevision: number,
  ): Promise<ApiEnvelope<UpdateMemberRolesResult>> {
    const envelope = await requestAddFamilyOwner({
      familyId,
      userId,
      expectedAuthorizationRevision: expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setMembers((current) =>
        current.map((member) =>
          member.userId === userId ? { ...member, roles: envelope.data.roles } : member,
        ),
      );
      setAuthorizationRevision(envelope.data.authorizationRevision);
    }
    return envelope;
  }

  async function removeFamilyOwner(
    userId: string,
    expectedRevision: number,
  ): Promise<ApiEnvelope<null>> {
    const envelope = await requestRemoveFamilyOwner({
      familyId,
      userId,
      expectedAuthorizationRevision: expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setMembers((current) =>
        current.map((member) => {
          if (member.userId !== userId) return member;
          const remaining = member.roles.filter((role) => role !== "family_owner");
          return {
            ...member,
            roles: remaining.length > 0 ? remaining : ["family_viewer"],
          };
        }),
      );
      setAuthorizationRevision((current) => current + 1);
    }
    return envelope;
  }

  async function setOverride(
    userId: string,
    input: CapabilityOverrideInput,
    expectedRevision: number,
  ): Promise<ApiEnvelope<SetCapabilityOverrideResult>> {
    const envelope = await requestSetCapabilityOverride({
      familyId,
      userId,
      input,
      expectedAuthorizationRevision: expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setOverrides((current) => upsertOverride(current, envelope.data.override));
      setAuthorizationRevision(envelope.data.authorizationRevision);
    }
    return envelope;
  }

  async function deleteOverride(
    overrideId: string,
    expectedRevision: number,
  ): Promise<ApiEnvelope<DeleteCapabilityOverrideResult>> {
    const envelope = await requestDeleteCapabilityOverride({
      familyId,
      overrideId,
      expectedAuthorizationRevision: expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setOverrides((current) => current.filter((override) => override.overrideId !== overrideId));
      setAuthorizationRevision(envelope.data.authorizationRevision);
    }
    return envelope;
  }

  async function loadMoreOverrides(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestListCapabilityOverrides({
      familyId,
      cursor: pageInfo.nextCursor,
      limit: ACCESS_OVERRIDE_PAGE_SIZE,
    });
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      setLoadingMore(false);
      return;
    }
    setOverrides((current) => appendOverrides(current, envelope.data.overrides));
    setPageInfo(envelope.data.pageInfo);
    setAuthorizationRevision(envelope.data.authorizationRevision);
    setLoadingMore(false);
  }

  return {
    members,
    overrides,
    pageInfo,
    authorizationRevision,
    loadingMore,
    loadMoreError,
    updateMemberRole,
    addFamilyOwner,
    removeFamilyOwner,
    setOverride,
    deleteOverride,
    loadMoreOverrides,
  };
}
