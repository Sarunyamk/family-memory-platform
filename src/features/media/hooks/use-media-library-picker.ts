"use client";

import { useEffect, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEDIA_LIBRARY_PAGE_SIZE } from "../constants/media-library-content";
import type { MediaLibraryItemView, MediaLibraryPageInfo } from "../types";
import { requestListMediaLibrary } from "../utils/request-list-media-library";

const EMPTY_PAGE_INFO: MediaLibraryPageInfo = { nextCursor: null, hasMore: false };

/** Visible-library picker state used by profile/other reuse surfaces. */
export function useMediaLibraryPicker(params: {
  familyId: string;
  onSelect: (mediaId: string) => Promise<boolean>;
}) {
  const { familyId, onSelect } = params;
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<readonly MediaLibraryItemView[]>([]);
  const [pageInfo, setPageInfo] = useState<MediaLibraryPageInfo>(EMPTY_PAGE_INFO);
  const [phase, setPhase] = useState<"loading" | "idle" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const requestSequence = useRef(0);

  const trimmedQuery = query.trim();

  useEffect(() => {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    let active = true;
    const delay = trimmedQuery.length > 0 ? 300 : 0;
    const timeout = setTimeout(async () => {
      if (!active) return;
      setPhase("loading");
      setErrorMessage(null);
      setLoadMoreError(null);
      setLoadingMore(false);
      const envelope = await requestListMediaLibrary({
        familyId,
        query: {
          query: trimmedQuery || undefined,
          status: "visible",
          limit: MEDIA_LIBRARY_PAGE_SIZE,
        },
      });
      if (!active || requestSequence.current !== sequence) return;
      if (!envelope.ok) {
        setPhase("error");
        setErrorMessage(formatApiErrorNotice(envelope.error));
        return;
      }
      setItems(envelope.data.items);
      setPageInfo(envelope.data.pageInfo);
      setPhase("idle");
    }, delay);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [familyId, reloadToken, trimmedQuery]);

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore || phase === "loading") return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestListMediaLibrary({
      familyId,
      query: {
        query: trimmedQuery || undefined,
        status: "visible",
        cursor: pageInfo.nextCursor,
        limit: MEDIA_LIBRARY_PAGE_SIZE,
      },
    });
    if (requestSequence.current !== sequence) return;
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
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

  async function choose(mediaId: string): Promise<void> {
    if (selectingId) return;
    setSelectingId(mediaId);
    await onSelect(mediaId);
    setSelectingId(null);
  }

  return {
    query,
    setQuery,
    items,
    pageInfo,
    phase,
    errorMessage,
    loadingMore,
    loadMoreError,
    loadMore,
    retry,
    selectingId,
    choose,
    hasActiveQuery: trimmedQuery.length > 0,
  };
}
