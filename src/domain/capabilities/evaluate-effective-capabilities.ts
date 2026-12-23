import {
  CAPABILITIES,
  CAPABILITY_SCOPES,
  FAMILY_ROLE_CAPABILITY_PRESETS,
  GROUP_ROLE_CAPABILITY_PRESETS,
  type CapabilityName,
  type CapabilityScopeName,
  type OverrideEffectName,
} from "@/domain/constants/capabilities";
import type { FamilyRoleName, GroupRoleName } from "@/domain/constants/family-roles";

export type CapabilityOverrideEvaluationRecord = {
  capability: CapabilityName;
  scope: CapabilityScopeName;
  groupId: string | null;
  effect: OverrideEffectName;
};

export type CapabilityEvaluationInput = {
  familyRoles: readonly FamilyRoleName[];
  groupMemberships?: ReadonlyArray<{
    groupId: string;
    roles: readonly GroupRoleName[];
  }>;
  overrides: readonly CapabilityOverrideEvaluationRecord[];
  groupId?: string | null;
};

export type EffectiveCapabilities = Record<CapabilityName, boolean>;

export function isCapabilityAllowedForScope(
  capability: CapabilityName,
  scope: CapabilityScopeName,
): boolean {
  return (CAPABILITY_SCOPES[capability] as readonly CapabilityScopeName[]).includes(scope);
}

/**
 * Computes catalog capabilities for a Family member (optionally inside one
 * Group). Effective set = role presets ∪ allow overrides − deny overrides.
 * Family-scope overrides inherit into every group; explicit deny always wins;
 * group-scope overrides only apply when the user belongs to that group.
 */
export function evaluateEffectiveCapabilities(
  input: CapabilityEvaluationInput,
): EffectiveCapabilities {
  const effective = Object.fromEntries(
    CAPABILITIES.map((capability) => [capability, false]),
  ) as EffectiveCapabilities;

  if (input.familyRoles.length === 0) return effective;

  const memberGroupIds = new Set((input.groupMemberships ?? []).map((item) => item.groupId));

  const enable = (capability: CapabilityName): void => {
    effective[capability] = true;
  };

  for (const role of input.familyRoles) {
    for (const capability of FAMILY_ROLE_CAPABILITY_PRESETS[role]) enable(capability);
  }

  if (input.groupId) {
    const membership = (input.groupMemberships ?? []).find(
      (item) => item.groupId === input.groupId,
    );
    for (const role of membership?.roles ?? []) {
      for (const capability of GROUP_ROLE_CAPABILITY_PRESETS[role]) enable(capability);
    }
  }

  const applies = (override: CapabilityOverrideEvaluationRecord): boolean => {
    if (!isCapabilityAllowedForScope(override.capability, override.scope)) return false;
    if (override.scope === "family") return true;
    if (!input.groupId) return false;
    if (override.groupId !== input.groupId) return false;
    return memberGroupIds.has(override.groupId);
  };

  for (const override of input.overrides) {
    if (override.effect === "allow" && applies(override)) enable(override.capability);
  }
  for (const override of input.overrides) {
    if (override.effect === "deny" && applies(override)) effective[override.capability] = false;
  }

  return effective;
}
