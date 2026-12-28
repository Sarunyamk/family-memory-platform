"use client";

import { useEffect, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMORY_LIST_PAGE_SIZE } from "../constants/memories-content";
import type { MemoryListItemView, MemoryListPageInfo, MemoryListStatusFilter } from "../types";
import { nextMemoryLikeBloom, type MemoryLikeBloom } from "../utils/memory-like-bloom";
import { requestListMemories } from "../utils/request-list-memories";
import { requestSetMemoryLike } from "../utils/request-set-memory-like";

export type UseMemoriesExplorerParams = {
  familyId: string;
  initialItems: readonly MemoryListItemView[];
  initialPageInfo: MemoryListPageInfo;
};

type MemoriesLoadPhase = "idle" | "loading" | "error";

/**
 * Real Memories list state: status tabs call the authenticated list API,
 * stale responses are ignored, cursor pages append, and like toggles update
 * the visible card from the API's current-rights response.
 */
export function useMemoriesExplorer({
  familyId,
  initialItems,
  initialPageInfo,
}: UseMemoriesExplorerParams) {
  const [statusFilter, setStatusFilter] = useState<MemoryListStatusFilter>("all");
  const [items, setItems] = useState<readonly MemoryListItemView[]>(initialItems);
  const [pageInfo, setPageInfo] = useState<MemoryListPageInfo>(initialPageInfo);
  const [phase, setPhase] = useState<MemoriesLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [likePendingId, setLikePendingId] = useState<string | null>(null);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [likeBloomByMemoryId, setLikeBloomByMemoryId] = useState<Record<string, MemoryLikeBloom>>(
    {},
  );
  const requestSequence = useRef(0);
  const lastFilterKey = useRef<string | null>(null);
  const likePendingRef = useRef(false);

  const filterKey = `${statusFilter}|${reloadToken}`;

  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    const isInitialDefault =
      lastFilterKey.current === null && statusFilter === "all" && reloadToken === 0;
    lastFilterKey.current = filterKey;
    if (isInitialDefault) return;

    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    setPhase("loading");
    setErrorMessage(null);
    setLoadMoreError(null);
    setLikeError(null);
    setLikeBloomByMemoryId({});
    setLoadingMore(false);

    void (async () => {
      const envelope = await requestListMemories({
        familyId,
        query: {
          status: statusFilter,
          limit: MEMORY_LIST_PAGE_SIZE,
        },
      });
      if (requestSequence.current !== sequence) return;
      if (!envelope.ok) {
        setPhase("error");
        setErrorMessage(formatApiErrorNotice(envelope.error));
        return;
      }
      setItems(envelope.data.items);
      setPageInfo(envelope.data.pageInfo);
      setPhase("idle");
    })();
  }, [familyId, filterKey, reloadToken, statusFilter]);

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore || phase === "loading") return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestListMemories({
      familyId,
      query: {
        status: statusFilter,
        cursor: pageInfo.nextCursor,
        limit: MEMORY_LIST_PAGE_SIZE,
      },
    });
    if (requestSequence.current !== sequence) return;
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      setLoadingMore(false);
      return;
    }
    setItems((current) => {
      const existing = new Set(current.map((item) => item.memoryId));
      return [...current, ...envelope.data.items.filter((item) => !existing.has(item.memoryId))];
    });
    setPageInfo(envelope.data.pageInfo);
    setLoadingMore(false);
  }

  async function toggleLike(memoryId: string): Promise<void> {
    if (likePendingRef.current) return;
    const target = items.find((item) => item.memoryId === memoryId);
    if (!target || target.status !== "published") return;
    likePendingRef.current = true;
    setLikePendingId(memoryId);
    setLikeError(null);
    const envelope = await requestSetMemoryLike({
      familyId,
      memoryId,
      liked: target.likeInfo.likedByViewer,
    });
    likePendingRef.current = false;
    setLikePendingId(null);
    if (!envelope.ok) {
      setLikeError(formatApiErrorNotice(envelope.error));
      return;
    }
    setItems((current) =>
      current.map((item) =>
        item.memoryId === memoryId
          ? {
              ...item,
              likeInfo: {
                count: envelope.data.count,
                likedByViewer: envelope.data.likedByViewer,
              },
            }
          : item,
      ),
    );
    setLikeBloomByMemoryId((current) => ({
      ...current,
      [memoryId]: nextMemoryLikeBloom(current[memoryId] ?? null, envelope.data.likedByViewer),
    }));
  }

  function retry(): void {
    setReloadToken((value) => value + 1);
  }

  return {
    statusFilter,
    setStatusFilter,
    items,
    pageInfo,
    phase,
    errorMessage,
    loadingMore,
    loadMoreError,
    loadMore,
    likePendingId,
    likeError,
    likeBloomByMemoryId,
    toggleLike,
    retry,
  };
}
