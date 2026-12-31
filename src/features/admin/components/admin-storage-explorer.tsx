"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import { useAdminStorageExplorer } from "../hooks/use-admin-storage-explorer";
import type { AdminStorageOverview } from "../types";
import { AdminStorageFamilyCard } from "./admin-storage-family-card";
import { AdminStorageRequestsSection } from "./admin-storage-requests-section";
import { AdminStorageSystemCard } from "./admin-storage-system-card";

export function AdminStorageExplorer({
  initialOverview,
}: {
  initialOverview: AdminStorageOverview;
}) {
  const explorer = useAdminStorageExplorer(initialOverview);
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [explorer.successMessage]);

  return (
    <div className="flex flex-col gap-5">
      {explorer.successMessage ? (
        <p
          ref={successRef}
          id="admin-storage-success"
          role="status"
          tabIndex={-1}
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {explorer.successMessage}
        </p>
      ) : null}
      {explorer.reloadError ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{ADMIN_STORAGE_CONTENT.reloadErrorTitle}</p>
          <p>{explorer.reloadError}</p>
          <div>
            <Button
              type="button"
              variant="secondary"
              disabled={explorer.reloadPending}
              onClick={explorer.retryReload}
            >
              {explorer.reloadPending
                ? ADMIN_STORAGE_CONTENT.loadingLabel
                : ADMIN_STORAGE_CONTENT.retryLabel}
            </Button>
          </div>
        </div>
      ) : null}
      <AdminStorageSystemCard system={explorer.overview.system} />
      <Card>
        <CardHeader>
          <CardTitle as="h2">{ADMIN_STORAGE_CONTENT.familiesTitle}</CardTitle>
          <CardDescription>{ADMIN_STORAGE_CONTENT.familiesDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {explorer.overview.families.length === 0 ? (
            <EmptyState
              title={ADMIN_STORAGE_CONTENT.familiesEmptyTitle}
              description={ADMIN_STORAGE_CONTENT.familiesEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {explorer.overview.families.map((family) => (
                <li key={`${family.familyId}:${family.revision}`}>
                  <AdminStorageFamilyCard family={family} onUpdateCap={explorer.updateCap} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <AdminStorageRequestsSection
        requests={explorer.overview.storageRequests}
        onApprove={explorer.approveRequest}
        onReject={explorer.rejectRequest}
      />
    </div>
  );
}
