import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type { StoragePoolView } from "../types";

function storageMetric(label: string, value: string) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-background/40 px-3 py-2">
      <dt className="text-meta font-medium text-muted">{label}</dt>
      <dd className="break-words text-label font-semibold text-foreground">{value}</dd>
    </div>
  );
}

export function FamilyStorageCard({
  storage,
  isSuperAdmin,
}: {
  storage: StoragePoolView;
  isSuperAdmin: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{QUOTA_CONTENT.storageTitle}</CardTitle>
        <CardDescription>{QUOTA_CONTENT.storageDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {storageMetric(QUOTA_CONTENT.storageUsedLabel, formatStorageBytes(storage.usedBytes))}
          {storageMetric(
            QUOTA_CONTENT.storageReservedLabel,
            formatStorageBytes(storage.reservedBytes),
          )}
          {storageMetric(
            QUOTA_CONTENT.storagePendingCleanupLabel,
            formatStorageBytes(storage.pendingCleanupBytes),
          )}
          {storageMetric(
            QUOTA_CONTENT.storageCeilingLabel,
            formatStorageBytes(storage.ceilingBytes),
          )}
          {storageMetric(
            QUOTA_CONTENT.storageRemainingLabel,
            formatStorageBytes(storage.remainingBytes),
          )}
        </dl>
        {isSuperAdmin ? (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-background/40 p-3">
            <p className="text-meta text-ink-2">{QUOTA_CONTENT.storageAdminNote}</p>
            <div>
              <ButtonLink href="/admin/storage" variant="secondary">
                {QUOTA_CONTENT.storageAdminLinkLabel}
              </ButtonLink>
            </div>
          </div>
        ) : (
          <p className="text-meta text-muted">{QUOTA_CONTENT.storageSuperAdminNote}</p>
        )}
      </CardContent>
    </Card>
  );
}
