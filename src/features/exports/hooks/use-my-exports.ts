"use client";

import { useState } from "react";
import { EXPORT_LIST_DEFAULT_LIMIT } from "@/domain/constants/exports";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { EXPORTS_CONTENT } from "../constants/exports-content";
import type { MyExportPageInfo, MyExportView } from "../types";
import { isExportActive } from "../utils/is-export-active";
import { requestCreateMyExport } from "../utils/request-create-my-export";
import { requestListMyExports } from "../utils/request-list-my-exports";

function appendUnique(
  current: readonly MyExportView[],
  incoming: readonly MyExportView[],
): MyExportView[] {
  const seen = new Set(current.map((item) => item.exportId));
  return [...current, ...incoming.filter((item) => !seen.has(item.exportId))];
}

export function useMyExports(params: {
  initialExports: readonly MyExportView[];
  initialPageInfo: MyExportPageInfo;
}) {
  const [exports, setExports] = useState<readonly MyExportView[]>(params.initialExports);
  const [pageInfo, setPageInfo] = useState<MyExportPageInfo>(params.initialPageInfo);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  async function createExport(): Promise<ApiEnvelope<MyExportView>> {
    const envelope = await requestCreateMyExport({
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setExports((current) => {
        const exists = current.some((item) => item.exportId === envelope.data.exportId);
        if (!exists) return [envelope.data, ...current];
        return current.map((item) =>
          item.exportId === envelope.data.exportId ? envelope.data : item,
        );
      });
    }
    return envelope;
  }

  async function loadMore(): Promise<void> {
    if (loadingMore || !pageInfo.nextCursor) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestListMyExports({
      cursor: pageInfo.nextCursor,
      limit: EXPORT_LIST_DEFAULT_LIMIT,
    });
    setLoadingMore(false);
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      return;
    }
    setExports((current) => appendUnique(current, envelope.data.exports));
    setPageInfo(envelope.data.pageInfo);
  }

  const hasActiveExport = exports.some((item) => isExportActive(item.status));

  return {
    exports,
    pageInfo,
    hasActiveExport,
    loadingMore,
    loadMoreError,
    loadMoreLabel: EXPORTS_CONTENT.loadMoreLabel,
    createExport,
    loadMore,
  };
}
