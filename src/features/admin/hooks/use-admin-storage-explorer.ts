"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import type {
  AdminStorageOverview,
  AdminStorageRequestRecord,
  AdminStorageRequestView,
  ApproveStorageRequestResult,
  UpdateStorageCapResult,
} from "../types";
import { requestAdminStorageOverview } from "../utils/request-admin-storage-overview";
import { requestApproveStorageRequest } from "../utils/request-approve-storage-request";
import { requestRejectStorageRequest } from "../utils/request-reject-storage-request";
import { requestUpdateStorageCap } from "../utils/request-update-storage-cap";

export function useAdminStorageExplorer(initialOverview: AdminStorageOverview) {
  const [overview, setOverview] = useState<AdminStorageOverview>(initialOverview);
  const [reloadPending, setReloadPending] = useState(false);
  const [reloadError, setReloadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function reloadOverview(): Promise<boolean> {
    setReloadPending(true);
    setReloadError(null);
    const envelope = await requestAdminStorageOverview();
    setReloadPending(false);
    if (!envelope.ok) {
      setReloadError(formatApiErrorNotice(envelope.error));
      return false;
    }
    setOverview(envelope.data);
    return true;
  }

  async function updateCap(
    familyId: string,
    storageCapBytes: number,
    expectedRevision: number,
  ): Promise<ApiEnvelope<UpdateStorageCapResult>> {
    setSuccessMessage(null);
    const envelope = await requestUpdateStorageCap({
      familyId,
      storageCapBytes,
      expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) return envelope;
    const familyName =
      overview.families.find((family) => family.familyId === familyId)?.familyName ?? familyId;
    await reloadOverview();
    setSuccessMessage(
      `${ADMIN_STORAGE_CONTENT.capSuccessPrefix}${familyName}${ADMIN_STORAGE_CONTENT.capSuccessSuffix}`,
    );
    return envelope;
  }

  async function approveRequest(
    request: AdminStorageRequestView,
    grantedBytes: number,
  ): Promise<ApiEnvelope<ApproveStorageRequestResult>> {
    setSuccessMessage(null);
    const envelope = await requestApproveStorageRequest({
      familyId: request.familyId,
      requestId: request.requestId,
      grantedBytes,
      expectedRequestRevision: request.revision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) return envelope;
    await reloadOverview();
    setSuccessMessage(
      `${ADMIN_STORAGE_CONTENT.approveSuccessPrefix}${request.familyName}${ADMIN_STORAGE_CONTENT.approveSuccessSuffix}`,
    );
    return envelope;
  }

  async function rejectRequest(
    request: AdminStorageRequestView,
    reason?: string,
  ): Promise<ApiEnvelope<AdminStorageRequestRecord>> {
    setSuccessMessage(null);
    const envelope = await requestRejectStorageRequest({
      familyId: request.familyId,
      requestId: request.requestId,
      expectedRequestRevision: request.revision,
      reason,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) return envelope;
    await reloadOverview();
    setSuccessMessage(
      `${ADMIN_STORAGE_CONTENT.rejectSuccessPrefix}${request.familyName}${ADMIN_STORAGE_CONTENT.rejectSuccessSuffix}`,
    );
    return envelope;
  }

  function retryReload(): void {
    void reloadOverview();
  }

  return {
    overview,
    reloadPending,
    reloadError,
    successMessage,
    updateCap,
    approveRequest,
    rejectRequest,
    retryReload,
  };
}
