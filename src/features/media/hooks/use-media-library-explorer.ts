"use client";

import { useEffect, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEDIA_LIBRARY_PAGE_SIZE } from "../constants/media-library-content";
import type {
  MediaLibraryItemView,
  MediaLibraryPageInfo,
  MediaLibraryStatusFilter,
} from "../types";
import { requestListMediaLibrary } from "../utils/request-list-media-library";

export type UseMediaLibraryExplorerParams = {
  familyId: string;
  initialItems: readonly MediaLibraryItemView[];
  initialPageInfo: MediaLibraryPageInfo;
};

export type MediaLibraryLoadPhase = "idle" | "loading" | "error";

/**
 * Media library list state: debounced search, visible/hidden tabs, cursor
 * pagination, and stale-response protection against authenticated API reads.
 */
export function useMediaLibraryExplorer({
  familyId,
  initialItems,
  initialPageInfo,
}: UseMediaLibraryExplorerParams) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<MediaLibraryStatusFilter>("visible");
  const [items, setItems] = useState<readonly MediaLibraryItemView[]>(initialItems);
  const [pageInfo, setPageInfo] = useState<MediaLibraryPageInfo>(initialPageInfo);
  const [phase, setPhase] = useState<MediaLibraryLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestSequence = useRef(0);
  const lastFilterKey = useRef<string | null>(null);

  const trimmedQuery = query.trim();
  const filterKey = `${trimmedQuery}|${statusFilter}|${reloadToken}`;

  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    const isInitialDefault =
      lastFilterKey.current === null &&
      trimmedQuery.length === 0 &&
      statusFilter === "visible" &&
      reloadToken === 0;
    lastFilterKey.current = filterKey;
    if (isInitialDefault) return;

    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    setPhase("loading");
    setErrorMessage(null);
    setLoadMoreError(null);
    setLoadingMore(false);

    const delay = trimmedQuery.length > 0 ? 300 : 0;
    const timeout = setTimeout(async () => {
      const envelope = await requestListMediaLibrary({
        familyId,
        query: {
          query: trimmedQuery || undefined,
          status: statusFilter,
          limit: MEDIA_LIBRARY_PAGE_SIZE,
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
    }, delay);

    return () => clearTimeout(timeout);
  }, [familyId, filterKey, reloadToken, statusFilter, trimmedQuery]);

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore || phase === "loading") return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestListMediaLibrary({
      familyId,
      query: {
        query: trimmedQuery || undefined,
        status: statusFilter,
        cursor: pageInfo.nextCursor,
        limit: MEDIA_LIBRARY_PAGE_SIZE,
      },
    });
    if (requestSequence.current !== sequence) return;
    if (!envelope.ok) {
      setLoadMoreError(`${formatApiErrorNotice(envelope.error)}`);
      setLoadingMore(false);
      return;
    }
    setItems((current) => {
      const existing = new Set(current.map((item) => item.mediaId));
      return [...current, ...envelope.data.items.filter((item) => !existing.has(item.mediaId))];
    });
    setPageInfo(envelope.data.pageInfo);
    setLoadingMore(false);
  }

  function retry(): void {
    setReloadToken((value) => value + 1);
  }

  function refreshList(): void {
    setReloadToken((value) => value + 1);
  }

  function resetQuery(): void {
    setQuery("");
  }

  return {
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    items,
    pageInfo,
    phase,
    errorMessage,
    loadingMore,
    loadMoreError,
    loadMore,
    retry,
    refreshList,
    resetQuery,
    hasActiveQuery: trimmedQuery.length > 0,
  };
}
