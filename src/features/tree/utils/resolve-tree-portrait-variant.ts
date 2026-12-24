/**
 * Stable decorative palette index for a member's placeholder portrait.
 * Keeps the same illustrated card colors for list, tree, and detail views.
 */
export function resolveTreePortraitVariant(memberId: string): number {
  let hash = 0;
  for (const character of memberId) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
  }
  return hash % 5;
}
