import type { MemberSiblingOrderMember } from "../types";

export type SiblingOrderDirection = "up" | "down";

/** Moves one item by one slot; out-of-range moves return an unchanged copy. */
export function moveSiblingOrderItem(
  order: readonly string[],
  index: number,
  direction: SiblingOrderDirection,
): string[] {
  const next = [...order];
  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || index >= next.length || targetIndex < 0 || targetIndex >= next.length) {
    return next;
  }
  const current = next[index];
  const target = next[targetIndex];
  if (current === undefined || target === undefined) return next;
  next[index] = target;
  next[targetIndex] = current;
  return next;
}

export function isSameSiblingOrder(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((id, index) => id === second[index]);
}

/** Applies the backend-confirmed order to known child entries safely. */
export function applySiblingOrderToChildren<T extends { memberId: string }>(
  children: readonly T[],
  orderedIds: readonly string[],
): T[] {
  const byId = new Map(children.map((child) => [child.memberId, child]));
  const ordered: T[] = [];
  const seen = new Set<string>();
  for (const id of orderedIds) {
    const child = byId.get(id);
    if (child && !seen.has(id)) {
      ordered.push(child);
      seen.add(id);
    }
  }
  for (const child of children) {
    if (!seen.has(child.memberId)) ordered.push(child);
  }
  return ordered;
}

export function formatSiblingOrderMemberLabel(member: MemberSiblingOrderMember): string {
  const aliasPart = member.alias ? ` (${member.alias})` : "";
  return `${member.nickname}${aliasPart}`;
}

export function formatSiblingOrderParentsLabel(
  parents: readonly MemberSiblingOrderMember[],
): string {
  return parents.map(formatSiblingOrderMemberLabel).join(" และ ");
}
