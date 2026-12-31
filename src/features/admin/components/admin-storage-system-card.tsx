import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import type { AdminStorageSystemView } from "../types";

function systemMetric(label: string, value: string) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-background/40 px-3 py-2">
      <dt className="text-meta font-medium text-muted">{label}</dt>
      <dd className="break-words text-label font-semibold text-foreground">{value}</dd>
    </div>
  );
}

export function AdminStorageSystemCard({ system }: { system: AdminStorageSystemView }) {
  const capLabel =
    system.capBytes === null
      ? ADMIN_STORAGE_CONTENT.systemCapUnset
      : formatStorageBytes(system.capBytes);
  const remainingLabel =
    system.remainingBytes === null
      ? ADMIN_STORAGE_CONTENT.noneValue
      : formatStorageBytes(system.remainingBytes);
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ADMIN_STORAGE_CONTENT.systemTitle}</CardTitle>
        <CardDescription>{ADMIN_STORAGE_CONTENT.systemDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {systemMetric(ADMIN_STORAGE_CONTENT.usedLabel, formatStorageBytes(system.usedBytes))}
          {systemMetric(
            ADMIN_STORAGE_CONTENT.reservedLabel,
            formatStorageBytes(system.reservedBytes),
          )}
          {systemMetric(
            ADMIN_STORAGE_CONTENT.pendingCleanupLabel,
            formatStorageBytes(system.pendingCleanupBytes),
          )}
          {systemMetric(
            ADMIN_STORAGE_CONTENT.totalTrackedLabel,
            formatStorageBytes(system.totalTrackedBytes),
          )}
          {systemMetric(ADMIN_STORAGE_CONTENT.capLabel, capLabel)}
          {systemMetric(ADMIN_STORAGE_CONTENT.remainingLabel, remainingLabel)}
        </dl>
        <p className="text-meta text-muted">{ADMIN_STORAGE_CONTENT.envOnlyNote}</p>
      </CardContent>
    </Card>
  );
}
