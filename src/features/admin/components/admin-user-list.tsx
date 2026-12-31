import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import type {
  AdminUserView,
  IssuedRecoveryData,
  UpdatePlatformRoleResult,
  UpdateUserStatusResult,
} from "../types";
import { AdminUserCard } from "./admin-user-card";

export function AdminUserList({
  users,
  onUpdateStatus,
  onUpdatePlatformRole,
  onIssueRecovery,
}: {
  users: readonly AdminUserView[];
  onUpdateStatus: (
    userId: string,
    status: "active" | "inactive",
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateUserStatusResult>>;
  onUpdatePlatformRole: (
    userId: string,
    role: "platform_super_admin" | null,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdatePlatformRoleResult>>;
  onIssueRecovery: (userId: string) => Promise<ApiEnvelope<IssuedRecoveryData>>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ADMIN_ACCOUNTS_CONTENT.usersTitle}</CardTitle>
        <CardDescription>{ADMIN_ACCOUNTS_CONTENT.usersDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {users.length === 0 ? (
          <EmptyState title={ADMIN_ACCOUNTS_CONTENT.usersEmpty} />
        ) : (
          <ul className="flex flex-col gap-3">
            {users.map((user) => (
              <AdminUserCard
                key={user.userId}
                user={user}
                onUpdateStatus={onUpdateStatus}
                onUpdatePlatformRole={onUpdatePlatformRole}
                onIssueRecovery={onIssueRecovery}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
