const TREE_FOLD_STORAGE_PREFIX = "ourroots:tree:folds:";

function foldStorageKey(familyId: string, scopeKey: string): string {
  return `${TREE_FOLD_STORAGE_PREFIX}${familyId}:${scopeKey}`;
}

/**
 * Reads per-device folded branch keys. Returns null when the device has no
 * saved preference so the caller can apply the first-visit default.
 */
export function readStoredCollapsedBranchKeys(
  familyId: string,
  scopeKey = "family",
): string[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(foldStorageKey(familyId, scopeKey));
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    if (!parsed.every((item): item is string => typeof item === "string")) return null;
    return [...new Set(parsed)];
  } catch {
    return null;
  }
}

export function saveStoredCollapsedBranchKeys(
  familyId: string,
  collapsedKeys: readonly string[],
  scopeKey = "family",
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      foldStorageKey(familyId, scopeKey),
      JSON.stringify([...new Set(collapsedKeys)].sort()),
    );
  } catch {
    // Private mode or full storage: folding still works in memory.
  }
}
