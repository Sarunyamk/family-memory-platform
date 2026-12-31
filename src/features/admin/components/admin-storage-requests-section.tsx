import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import type {
  AdminStorageRequestRecord,
  AdminStorageRequestView,
  ApproveStorageRequestResult,
} from "../types";
import { AdminStorageRequestCard } from "./admin-storage-request-card";

export function AdminStorageRequestsSection({
  requests,
  onApprove,
  onReject,
}: {
  requests: readonly AdminStorageRequestView[];
  onApprove: (
    request: AdminStorageRequestView,
    grantedBytes: number,
  ) => Promise<ApiEnvelope<ApproveStorageRequestResult>>;
  onReject: (
    request: AdminStorageRequestView,
    reason?: string,
  ) => Promise<ApiEnvelope<AdminStorageRequestRecord>>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ADMIN_STORAGE_CONTENT.requestsTitle}</CardTitle>
        <CardDescription>{ADMIN_STORAGE_CONTENT.requestsDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <EmptyState
            title={ADMIN_STORAGE_CONTENT.requestsEmptyTitle}
            description={ADMIN_STORAGE_CONTENT.requestsEmptyDescription}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {requests.map((request) => (
              <li key={`${request.requestId}:${request.revision}`}>
                <AdminStorageRequestCard
                  request={request}
                  onApprove={onApprove}
                  onReject={onReject}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
