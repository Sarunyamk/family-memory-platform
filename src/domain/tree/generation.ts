export type GenerationParentEdge = {
  parentId: string;
  childId: string;
};

export type GenerationPartnerEdge = {
  memberAId: string;
  memberBId: string;
};

export type GenerationStateResult = {
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  conflict: boolean;
};

export type ComputeGenerationStatesInput = {
  memberIds: readonly string[];
  parentEdges: readonly GenerationParentEdge[];
  partnerEdges: readonly GenerationPartnerEdge[];
  overrides: ReadonlyMap<string, number>;
};

function solveEffectiveGenerations(params: {
  memberIds: readonly string[];
  parentsOf: ReadonlyMap<string, readonly string[]>;
  partnersOf: ReadonlyMap<string, readonly string[]>;
  overrides: ReadonlyMap<string, number>;
}): Map<string, number> {
  const { memberIds, parentsOf, partnersOf, overrides } = params;
  const maxOverride = Math.max(1, ...overrides.values());
  const upperBound = Math.max(memberIds.length + 1, maxOverride) + memberIds.length;
  const effective = new Map<string, number>();
  for (const id of memberIds) effective.set(id, overrides.get(id) ?? 1);

  const maxIterations = memberIds.length + 2;
  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    let changed = false;
    const next = new Map<string, number>();
    for (const id of memberIds) {
      const parents = parentsOf.get(id) ?? [];
      let candidate: number;
      if (parents.length > 0) {
        let maxParent = 1;
        for (const parentId of parents) {
          const parentGen = effective.get(parentId);
          if (parentGen !== undefined && parentGen > maxParent) maxParent = parentGen;
        }
        candidate = maxParent + 1;
      } else {
        let maxPartner = 1;
        for (const partnerId of partnersOf.get(id) ?? []) {
          const partnerGen = effective.get(partnerId);
          if (partnerGen !== undefined && partnerGen > maxPartner) maxPartner = partnerGen;
        }
        candidate = maxPartner;
      }
      if (candidate > upperBound) candidate = upperBound;
      const own = overrides.get(id);
      const nextValue = own ?? candidate;
      next.set(id, nextValue);
      if (nextValue !== effective.get(id)) changed = true;
    }
    for (const [id, value] of next) effective.set(id, value);
    if (!changed) break;
  }
  return effective;
}

/**
 * Computes generation values from the active parent-child/partner graph.
 * Overrides are preserved for the member; descendants still recompute from
 * the effective value, and an override that disagrees with the graph-derived
 * value is surfaced as a conflict instead of being overwritten. Partner
 * sharing only applies to members with no active parents in the graph.
 */
export function computeGenerationStates(
  input: ComputeGenerationStatesInput,
): Map<string, GenerationStateResult> {
  const sortedMemberIds = [...new Set(input.memberIds)].sort();
  const memberSet = new Set(sortedMemberIds);

  const parentMap = new Map<string, string[]>();
  for (const edge of input.parentEdges) {
    if (!memberSet.has(edge.parentId) || !memberSet.has(edge.childId)) continue;
    if (edge.parentId === edge.childId) continue;
    const list = parentMap.get(edge.childId) ?? [];
    if (!list.includes(edge.parentId)) list.push(edge.parentId);
    parentMap.set(edge.childId, list);
  }
  const parentsOf = new Map<string, readonly string[]>();
  for (const [childId, parents] of parentMap) {
    parentsOf.set(childId, [...parents].sort());
  }

  const partnerMap = new Map<string, Set<string>>();
  for (const edge of input.partnerEdges) {
    if (!memberSet.has(edge.memberAId) || !memberSet.has(edge.memberBId)) continue;
    if (edge.memberAId === edge.memberBId) continue;
    const a = edge.memberAId;
    const b = edge.memberBId;
    if (!partnerMap.has(a)) partnerMap.set(a, new Set());
    if (!partnerMap.has(b)) partnerMap.set(b, new Set());
    partnerMap.get(a)?.add(b);
    partnerMap.get(b)?.add(a);
  }
  const partnersOf = new Map<string, readonly string[]>();
  for (const [id, partners] of partnerMap) {
    partnersOf.set(id, [...partners].sort());
  }

  const validOverrides = new Map<string, number>();
  for (const [id, value] of input.overrides) {
    if (memberSet.has(id) && Number.isInteger(value) && value >= 1) {
      validOverrides.set(id, value);
    }
  }

  const effective = solveEffectiveGenerations({
    memberIds: sortedMemberIds,
    parentsOf,
    partnersOf,
    overrides: validOverrides,
  });

  const results = new Map<string, GenerationStateResult>();
  for (const id of sortedMemberIds) {
    const override = validOverrides.get(id);
    const effectiveGeneration = effective.get(id) ?? 1;
    if (override === undefined) {
      results.set(id, {
        effectiveGeneration,
        computedGeneration: effectiveGeneration,
        hasOverride: false,
        conflict: false,
      });
      continue;
    }
    const withoutOwnOverride = new Map(validOverrides);
    withoutOwnOverride.delete(id);
    const computedMap = solveEffectiveGenerations({
      memberIds: sortedMemberIds,
      parentsOf,
      partnersOf,
      overrides: withoutOwnOverride,
    });
    const computedGeneration = computedMap.get(id) ?? 1;
    results.set(id, {
      effectiveGeneration,
      computedGeneration,
      hasOverride: true,
      conflict: override !== computedGeneration,
    });
  }
  return results;
}
