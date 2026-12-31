import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import type { AdminInvitationView, IssuedInvitationData } from "../types";
import { AdminInvitationCard } from "./admin-invitation-card";

export function AdminInvitationList({
  invitations,
  onRevoke,
  onReissue,
}: {
  invitations: readonly AdminInvitationView[];
  onRevoke: (invitationId: string) => Promise<ApiEnvelope<null>>;
  onReissue: (invitationId: string) => Promise<ApiEnvelope<IssuedInvitationData>>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ADMIN_ACCOUNTS_CONTENT.invitationsTitle}</CardTitle>
        <CardDescription>{ADMIN_ACCOUNTS_CONTENT.invitationsDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {invitations.length === 0 ? (
          <EmptyState title={ADMIN_ACCOUNTS_CONTENT.invitationsEmpty} />
        ) : (
          <ul className="flex flex-col gap-3">
            {invitations.map((invitation) => (
              <li key={invitation.invitationId}>
                <AdminInvitationCard
                  invitation={invitation}
                  onRevoke={onRevoke}
                  onReissue={onReissue}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
