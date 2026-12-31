import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { FAMILY_INVITATIONS_CONTENT } from "../constants/family-invitations-content";
import type { FamilyInvitationView, IssuedInvitationData } from "../types";
import { FamilyInvitationCard } from "./family-invitation-card";

export function FamilyInvitationList({
  invitations,
  onRevoke,
  onReissue,
}: {
  invitations: readonly FamilyInvitationView[];
  onRevoke: (invitationId: string) => Promise<ApiEnvelope<null>>;
  onReissue: (invitationId: string) => Promise<ApiEnvelope<IssuedInvitationData>>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{FAMILY_INVITATIONS_CONTENT.listTitle}</CardTitle>
        <CardDescription>{FAMILY_INVITATIONS_CONTENT.listDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {invitations.length === 0 ? (
          <EmptyState title={FAMILY_INVITATIONS_CONTENT.listEmpty} />
        ) : (
          <ul className="flex flex-col gap-3">
            {invitations.map((invitation) => (
              <li key={invitation.invitationId}>
                <FamilyInvitationCard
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
