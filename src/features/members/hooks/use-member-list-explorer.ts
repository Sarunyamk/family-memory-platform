"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import {
  MEMBER_FILTER_ALL_VALUE,
  MEMBER_LIST_PAGE_SIZE,
  isMemberLifeStatus,
} from "../constants/member-display";
import type { MemberCardView, MemberListPageInfo, MemberProfileApiView } from "../types";
import { buildMemberCardView } from "../utils/build-member-card-view";
import { requestListMembers } from "../utils/request-list-members";

export type UseMemberListExplorerParams = {
  familyId: string;
  initialMembers: readonly MemberProfileApiView[];
  initialPageInfo: MemberListPageInfo;
};

type LoadStatus = "idle" | "loading" | "error";

/**
 * Real Member directory state: filters call the authenticated members API,
 * debounce search text, ignore stale responses, and append cursor pages.
 */
export function useMemberListExplorer({
  familyId,
  initialMembers,
  initialPageInfo,
}: UseMemberListExplorerParams) {
  const [query, setQuery] = useState("");
  const [generation, setGeneration] = useState(MEMBER_FILTER_ALL_VALUE);
  const [lifeStatus, setLifeStatus] = useState(MEMBER_FILTER_ALL_VALUE);
  const [members, setMembers] = useState<readonly MemberProfileApiView[]>(initialMembers);
  const [pageInfo, setPageInfo] = useState<MemberListPageInfo>(initialPageInfo);
  const [status, setStatus] = useState<LoadStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const lastFilterKey = useRef<string | null>(null);

  const filterKey = `${query.trim()}|${generation}|${lifeStatus}|${reloadToken}`;

  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;

    const isInitialDefault =
      lastFilterKey.current === null &&
      query.trim() === "" &&
      generation === MEMBER_FILTER_ALL_VALUE &&
      lifeStatus === MEMBER_FILTER_ALL_VALUE &&
      reloadToken === 0;
    lastFilterKey.current = filterKey;
    if (isInitialDefault) return;

    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    setStatus("loading");
    setErrorMessage(null);
    setLoadMoreError(null);
    setLoadingMore(false);

    const delay = query.trim().length > 0 ? 300 : 0;
    const timeout = setTimeout(async () => {
      const envelope = await requestListMembers(familyId, {
        query: query.trim() || undefined,
        generation: generation === MEMBER_FILTER_ALL_VALUE ? undefined : Number(generation),
        lifeStatus: isMemberLifeStatus(lifeStatus) ? lifeStatus : undefined,
        limit: MEMBER_LIST_PAGE_SIZE,
      });
      if (requestSequence.current !== sequence) return;
      if (!envelope.ok) {
        setStatus("error");
        setErrorMessage(formatApiErrorNotice(envelope.error));
        return;
      }
      setMembers(envelope.data.members);
      setPageInfo(envelope.data.pageInfo);
      setStatus("idle");
    }, delay);

    return () => clearTimeout(timeout);
  }, [familyId, filterKey, generation, lifeStatus, query, reloadToken]);

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore || status === "loading") return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);

    const envelope = await requestListMembers(familyId, {
      query: query.trim() || undefined,
      generation: generation === MEMBER_FILTER_ALL_VALUE ? undefined : Number(generation),
      lifeStatus: isMemberLifeStatus(lifeStatus) ? lifeStatus : undefined,
      cursor: pageInfo.nextCursor,
      limit: MEMBER_LIST_PAGE_SIZE,
    });
    if (requestSequence.current !== sequence) return;
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      setLoadingMore(false);
      return;
    }

    setMembers((current) => {
      const existingIds = new Set(current.map((member) => member.memberId));
      return [
        ...current,
        ...envelope.data.members.filter((member) => !existingIds.has(member.memberId)),
      ];
    });
    setPageInfo(envelope.data.pageInfo);
    setLoadingMore(false);
  }

  function retry(): void {
    setReloadToken((value) => value + 1);
  }

  function resetFilters(): void {
    setQuery("");
    setGeneration(MEMBER_FILTER_ALL_VALUE);
    setLifeStatus(MEMBER_FILTER_ALL_VALUE);
  }

  const cards: readonly MemberCardView[] = useMemo(
    () => members.map(buildMemberCardView),
    [members],
  );
  const hasActiveFilters =
    query.trim().length > 0 ||
    generation !== MEMBER_FILTER_ALL_VALUE ||
    lifeStatus !== MEMBER_FILTER_ALL_VALUE;

  return {
    query,
    setQuery,
    generation,
    setGeneration,
    lifeStatus,
    setLifeStatus,
    cards,
    pageInfo,
    status,
    errorMessage,
    loadingMore,
    loadMoreError,
    hasActiveFilters,
    loadMore,
    retry,
    resetFilters,
  };
}
