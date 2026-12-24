const PARENT_SET_PREFIX = "ps_";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function canonicalParentIds(parentIds: readonly string[]): string[] {
  return [...new Set(parentIds.map((id) => id.toLowerCase()))].sort();
}

export function buildParentSetKey(parentIds: readonly string[]): string {
  const canonical = canonicalParentIds(parentIds);
  if (canonical.length === 0) {
    throw new Error("A parent set requires at least one parent");
  }
  return `${PARENT_SET_PREFIX}${canonical.join("_")}`;
}

export function parseParentSetKey(key: string): string[] | null {
  if (!key.startsWith(PARENT_SET_PREFIX)) return null;
  const ids = key.slice(PARENT_SET_PREFIX.length).split("_");
  if (ids.length === 0) return null;
  if (!ids.every((id) => UUID_PATTERN.test(id))) return null;
  const canonical = canonicalParentIds(ids);
  if (canonical.length !== ids.length) return null;
  if (buildParentSetKey(canonical) !== key) return null;
  return canonical;
}

export function buildParentSetKeysByChild(
  parentEdges: ReadonlyArray<{ parentId: string; childId: string }>,
): Map<string, string> {
  const parentsByChild = new Map<string, Set<string>>();
  for (const edge of parentEdges) {
    if (edge.parentId === edge.childId) continue;
    const set = parentsByChild.get(edge.childId) ?? new Set<string>();
    set.add(edge.parentId);
    parentsByChild.set(edge.childId, set);
  }
  const keyByChild = new Map<string, string>();
  for (const [childId, parents] of parentsByChild) {
    if (parents.size === 0) continue;
    keyByChild.set(childId, buildParentSetKey([...parents]));
  }
  return keyByChild;
}

export function collectChildrenByParentSetKey(
  parentEdges: ReadonlyArray<{ parentId: string; childId: string }>,
): Map<string, Set<string>> {
  const keyByChild = buildParentSetKeysByChild(parentEdges);
  const childrenByKey = new Map<string, Set<string>>();
  for (const [childId, key] of keyByChild) {
    const set = childrenByKey.get(key) ?? new Set<string>();
    set.add(childId);
    childrenByKey.set(key, set);
  }
  return childrenByKey;
}

/**
 * Stored order is authoritative for existing children; newly added children
 * are appended at the tail in deterministic createdAt/id order, and children
 * no longer in the parent set are omitted without disturbing relative order.
 */
export function computeEffectiveChildOrder(params: {
  storedOrder: readonly string[];
  currentChildren: ReadonlyArray<{ memberId: string; createdAt: Date }>;
}): string[] {
  const currentById = new Map(params.currentChildren.map((child) => [child.memberId, child]));
  const ordered: string[] = [];
  const seen = new Set<string>();
  for (const id of params.storedOrder) {
    if (!currentById.has(id) || seen.has(id)) continue;
    ordered.push(id);
    seen.add(id);
  }
  const missing = params.currentChildren
    .filter((child) => !seen.has(child.memberId))
    .sort((a, b) => {
      const timeDiff = a.createdAt.getTime() - b.createdAt.getTime();
      if (timeDiff !== 0) return timeDiff;
      return a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0;
    });
  for (const child of missing) ordered.push(child.memberId);
  return ordered;
}

export function pruneChildFromOrder(order: readonly string[], childId: string): string[] {
  return order.filter((id) => id !== childId);
}

export function appendChildToOrderTail(order: readonly string[], childId: string): string[] {
  return [...order.filter((id) => id !== childId), childId];
}
