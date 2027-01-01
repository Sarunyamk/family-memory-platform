"use client";

import { useState } from "react";
import { EXPORT_ACTIVE_STATUSES } from "@/domain/constants/exports";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import type { FamilyExportView } from "../types";
import { requestCreateFamilyExport } from "../utils/request-create-family-export";

export function useFamilyExports(params: {
  familyId: string;
  initialExports: readonly FamilyExportView[];
}) {
  const { familyId } = params;
  const [exports, setExports] = useState<readonly FamilyExportView[]>(params.initialExports);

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

  const hasActiveExport = exports.some((item) =>
    (EXPORT_ACTIVE_STATUSES as readonly string[]).includes(item.status),
  );

  return { exports, hasActiveExport, createExport };
}
