import { MEMBER_FILTER_ALL_VALUE } from "../constants/member-display";
import type { MemberCardView, MemberListFilters } from "../types";

function normalizeSearchText(value: string): string {
  return value.normalize("NFC").trim().toLowerCase();
}

/** Client-side filter for nickname/alias search and generation/life-status chips. */
export function filterMemberCards(
  cards: readonly MemberCardView[],
  filters: MemberListFilters,
): MemberCardView[] {
  const normalizedQuery = normalizeSearchText(filters.query);
  return cards.filter((card) => {
    if (filters.lifeStatus !== MEMBER_FILTER_ALL_VALUE && card.lifeStatus !== filters.lifeStatus) {
      return false;
    }
    if (
      filters.generation !== MEMBER_FILTER_ALL_VALUE &&
      String(card.effectiveGeneration) !== filters.generation
    ) {
      return false;
    }
    if (normalizedQuery.length === 0) return true;
    const nickname = normalizeSearchText(card.nickname);
    const alias = normalizeSearchText(card.alias ?? "");
    return nickname.includes(normalizedQuery) || alias.includes(normalizedQuery);
  });
}
