"use client";

import type { ApiEnvelope } from "@/lib/api/api-envelope";
import type { EditableFamilyRole } from "../utils/resolve-primary-family-role";
import { useAccessExplorer } from "../hooks/use-access-explorer";
import type {
  AccessCreationGrant,
  AccessGroupOption,
  AccessMember,
  CapabilityOverrideInput,
  CapabilityOverridePageInfo,
  CapabilityOverrideView,
  DeleteCapabilityOverrideResult,
  SetCapabilityOverrideResult,
  UpdateMemberRolesResult,
} from "../types";
import { AccessMemberRoleList } from "./access-member-role-list";
import { CapabilityOverrideFormSection } from "./capability-override-form-section";
import { CapabilityOverrideList } from "./capability-override-list";
import { CreationGrantSection } from "./creation-grant-section";

export function AccessExplorer({
  familyId,
  isSuperAdmin,
  initialMembers,
  initialOverrides,
  initialPageInfo,
  initialAuthorizationRevision,
  groups,
  initialCreationGrants,
}: {
  familyId: string;
  isSuperAdmin: boolean;
  initialMembers: readonly AccessMember[];
  initialOverrides: readonly CapabilityOverrideView[];
  initialPageInfo: CapabilityOverridePageInfo;
  initialAuthorizationRevision: number;
  groups: readonly AccessGroupOption[];
  initialCreationGrants: readonly AccessCreationGrant[];
}) {
  const explorer = useAccessExplorer({
    familyId,
    initialMembers,
    initialOverrides,
    initialPageInfo,
    initialRevision: initialAuthorizationRevision,
  });
  const targetOptions = isSuperAdmin
    ? explorer.members
    : explorer.members.filter((member) => !member.roles.includes("family_owner"));
  return (
    <div className="flex flex-col gap-5">
      <AccessMemberRoleList
        members={explorer.members}
        authorizationRevision={explorer.authorizationRevision}
        onUpdate={(
          userId: string,
          roles: readonly EditableFamilyRole[],
          expectedRevision: number,
        ): Promise<ApiEnvelope<UpdateMemberRolesResult>> =>
          explorer.updateMemberRole(userId, roles, expectedRevision)
        }
        onAddOwner={(userId, expectedRevision) => explorer.addFamilyOwner(userId, expectedRevision)}
        onRemoveOwner={(userId, expectedRevision) =>
          explorer.removeFamilyOwner(userId, expectedRevision)
        }
      />
      <CapabilityOverrideFormSection
        isSuperAdmin={isSuperAdmin}
        targetOptions={targetOptions}
        groups={groups}
        authorizationRevision={explorer.authorizationRevision}
        onSetOverride={(
          userId: string,
          input: CapabilityOverrideInput,
          expectedRevision: number,
        ): Promise<ApiEnvelope<SetCapabilityOverrideResult>> =>
          explorer.setOverride(userId, input, expectedRevision)
        }
      />
      <CapabilityOverrideList
        overrides={explorer.overrides}
        members={explorer.members}
        groups={groups}
        pageInfo={explorer.pageInfo}
        loadingMore={explorer.loadingMore}
        loadMoreError={explorer.loadMoreError}
        authorizationRevision={explorer.authorizationRevision}
        onDelete={(
          overrideId: string,
          expectedRevision: number,
        ): Promise<ApiEnvelope<DeleteCapabilityOverrideResult>> =>
          explorer.deleteOverride(overrideId, expectedRevision)
        }
        onLoadMore={() => {
          void explorer.loadMoreOverrides();
        }}
      />
      <CreationGrantSection familyId={familyId} initialGrants={initialCreationGrants} />
    </div>
  );
}
