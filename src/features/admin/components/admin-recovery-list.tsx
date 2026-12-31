import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { ADMIN_RECOVERY_CONTENT } from "../constants/recovery-content";
import type { AdminRecoveryView, IssuedRecoveryData } from "../types";
import { AdminRecoveryCard } from "./admin-recovery-card";

export function AdminRecoveryList({
  recoveries,
  onRevoke,
  onReissue,
}: {
  recoveries: readonly AdminRecoveryView[];
  onRevoke: (recoveryId: string) => Promise<ApiEnvelope<null>>;
  onReissue: (recoveryId: string) => Promise<ApiEnvelope<IssuedRecoveryData>>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ADMIN_RECOVERY_CONTENT.listTitle}</CardTitle>
        <CardDescription>{ADMIN_RECOVERY_CONTENT.listDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {recoveries.length === 0 ? (
          <EmptyState title={ADMIN_RECOVERY_CONTENT.listEmpty} />
        ) : (
          <ul className="flex flex-col gap-3">
            {recoveries.map((recovery) => (
              <li key={recovery.recoveryId}>
                <AdminRecoveryCard recovery={recovery} onRevoke={onRevoke} onReissue={onReissue} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
