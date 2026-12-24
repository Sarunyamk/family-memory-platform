"use client";

import { useMemo, useState } from "react";
import { MEMBER_FILTER_ALL_VALUE } from "../constants/member-display";
import type { MemberCardView } from "../types";
import { filterMemberCards } from "../utils/filter-member-cards";

export function useMemberListExplorer(cards: readonly MemberCardView[]) {
  const [query, setQuery] = useState("");
  const [generation, setGeneration] = useState(MEMBER_FILTER_ALL_VALUE);
  const [lifeStatus, setLifeStatus] = useState(MEMBER_FILTER_ALL_VALUE);

  const filteredCards = useMemo(
    () => filterMemberCards(cards, { query, generation, lifeStatus }),
    [cards, generation, lifeStatus, query],
  );
  const hasActiveFilters =
    query.trim().length > 0 ||
    generation !== MEMBER_FILTER_ALL_VALUE ||
    lifeStatus !== MEMBER_FILTER_ALL_VALUE;

  function resetFilters(): void {
    setQuery("");
    setGeneration(MEMBER_FILTER_ALL_VALUE);
    setLifeStatus(MEMBER_FILTER_ALL_VALUE);
  }

  return {
    query,
    setQuery,
    generation,
    setGeneration,
    lifeStatus,
    setLifeStatus,
    filteredCards,
    hasActiveFilters,
    resetFilters,
  };
}
