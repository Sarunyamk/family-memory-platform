import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type { StoragePoolView } from "../types";
import { formatQuotaBytes } from "../utils/format-quota-bytes";

function storageMetric(label: string, value: string) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-background/40 px-3 py-2">
      <dt className="text-meta font-medium text-muted">{label}</dt>
      <dd className="break-words text-label font-semibold text-foreground">{value}</dd>
    </div>
  );
}

export function FamilyStorageCard({ storage }: { storage: StoragePoolView }) {
  const ceilingLabel =
    storage.ceilingBytes === null
      ? QUOTA_CONTENT.storageUnset
      : formatQuotaBytes(storage.ceilingBytes);
  const remainingLabel =
    storage.remainingBytes === null
      ? QUOTA_CONTENT.storageNoneValue
      : formatQuotaBytes(storage.remainingBytes);
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{QUOTA_CONTENT.storageTitle}</CardTitle>
        <CardDescription>{QUOTA_CONTENT.storageDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {storageMetric(QUOTA_CONTENT.storageUsedLabel, formatQuotaBytes(storage.usedBytes))}
          {storageMetric(
            QUOTA_CONTENT.storageReservedLabel,
            formatQuotaBytes(storage.reservedBytes),
          )}
          {storageMetric(
            QUOTA_CONTENT.storagePendingCleanupLabel,
            formatQuotaBytes(storage.pendingCleanupBytes),
          )}
          {storageMetric(QUOTA_CONTENT.storageCeilingLabel, ceilingLabel)}
          {storageMetric(QUOTA_CONTENT.storageRemainingLabel, remainingLabel)}
        </dl>
        <p className="text-meta text-muted">{QUOTA_CONTENT.storageSuperAdminNote}</p>
      </CardContent>
    </Card>
  );
}
