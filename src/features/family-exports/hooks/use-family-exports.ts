"use client";

import { useState } from "react";
import { EXPORT_ACTIVE_STATUSES, EXPORT_LIST_DEFAULT_LIMIT } from "@/domain/constants/exports";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";
import type { FamilyExportPageInfo, FamilyExportView } from "../types";
import { requestCreateFamilyExport } from "../utils/request-create-family-export";
import { requestListFamilyExports } from "../utils/request-list-family-exports";

function appendUnique(
  current: readonly FamilyExportView[],
  incoming: readonly FamilyExportView[],
): FamilyExportView[] {
  const seen = new Set(current.map((item) => item.exportId));
  return [...current, ...incoming.filter((item) => !seen.has(item.exportId))];
}

export function useFamilyExports(params: {
  familyId: string;
  initialExports: readonly FamilyExportView[];
  initialPageInfo: FamilyExportPageInfo;
}) {
  const { familyId } = params;
  const [exports, setExports] = useState<readonly FamilyExportView[]>(params.initialExports);
  const [pageInfo, setPageInfo] = useState<FamilyExportPageInfo>(params.initialPageInfo);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  async function createExport(): Promise<ApiEnvelope<FamilyExportView>> {
    const envelope = await requestCreateFamilyExport({
      familyId,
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
    const envelope = await requestListFamilyExports({
      familyId,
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

  const hasActiveExport = exports.some((item) =>
    (EXPORT_ACTIVE_STATUSES as readonly string[]).includes(item.status),
  );

  return {
    exports,
    pageInfo,
    hasActiveExport,
    loadingMore,
    loadMoreError,
    loadMoreLabel: FAMILY_EXPORTS_CONTENT.loadMoreLabel,
    createExport,
    loadMore,
  };
}
