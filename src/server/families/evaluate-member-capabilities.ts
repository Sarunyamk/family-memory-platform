import type { CapabilityName } from "@/domain/constants/capabilities";
import {
  evaluateEffectiveCapabilities,
  type EffectiveCapabilities,
} from "@/domain/capabilities/evaluate-effective-capabilities";
import type { FamilyRoleName, GroupRoleName } from "@/domain/constants/family-roles";
import { fromPrismaCapability } from "@/server/auth/prisma-capabilities";
import type { DbClient } from "./family-access";

export type MemberCapabilityContext = {
  memberGroupIds: string[];
  groupMemberships: Array<{ groupId: string; roles: GroupRoleName[] }>;
  capabilities: EffectiveCapabilities;
};

type CapabilityReadClient = Pick<DbClient, "membership" | "groupMembership" | "capabilityOverride">;

export async function evaluateMemberCapabilitiesInFamily(params: {
  db: CapabilityReadClient;
  familyId: string;
  userId: string;
  groupId?: string | null;
}): Promise<MemberCapabilityContext> {
  const { db, familyId, userId, groupId = null } = params;
  const membership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId } },
    select: { roles: true },
  });
  if (!membership) {
    return {
      memberGroupIds: [],
      groupMemberships: [],
      capabilities: evaluateEffectiveCapabilities({ familyRoles: [], overrides: [] }),
    };
  }

  const groupMemberships = await db.groupMembership.findMany({
    where: { userId, group: { familyId } },
    select: { groupId: true, roles: true },
  });
  const overrides = await db.capabilityOverride.findMany({
    where: { familyId, userId },
    select: { capability: true, scope: true, groupId: true, effect: true },
  });

  const capabilities = evaluateEffectiveCapabilities({
    familyRoles: membership.roles as FamilyRoleName[],
    groupMemberships: groupMemberships.map((item) => ({
      groupId: item.groupId,
      roles: item.roles as GroupRoleName[],
    })),
    overrides: overrides.map((override) => ({
      capability: fromPrismaCapability(override.capability),
      scope: override.scope,
      groupId: override.groupId,
      effect: override.effect,
    })),
    groupId,
  });

  return {
    memberGroupIds: groupMemberships.map((item) => item.groupId),
    groupMemberships: groupMemberships.map((item) => ({
      groupId: item.groupId,
      roles: item.roles as GroupRoleName[],
    })),
    capabilities,
  };
}

export async function actorHasCapability(params: {
  db: CapabilityReadClient;
  familyId: string;
  userId: string;
  capability: CapabilityName;
  groupId?: string | null;
}): Promise<boolean> {
  const evaluated = await evaluateMemberCapabilitiesInFamily({
    db: params.db,
    familyId: params.familyId,
    userId: params.userId,
    groupId: params.groupId ?? null,
  });
  return evaluated.capabilities[params.capability];
}

export function enabledCapabilityNames(capabilities: EffectiveCapabilities): CapabilityName[] {
  return (Object.keys(capabilities) as CapabilityName[]).filter(
    (capability) => capabilities[capability],
  );
}
