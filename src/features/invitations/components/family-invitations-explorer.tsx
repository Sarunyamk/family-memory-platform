"use client";

import { IssuedInvitationNotice } from "@/components/invitations/issued-invitation-notice";
import { useFamilyInvitationsExplorer } from "../hooks/use-family-invitations-explorer";
import type { FamilyInvitationView, FamilyUnlinkedMemberOption } from "../types";
import { FamilyInvitationList } from "./family-invitation-list";
import { OwnerInvitationForm } from "./owner-invitation-form";

export function FamilyInvitationsExplorer({
  familyId,
  initialInvitations,
  members,
}: {
  familyId: string;
  initialInvitations: readonly FamilyInvitationView[];
  members: readonly FamilyUnlinkedMemberOption[];
}) {
  const explorer = useFamilyInvitationsExplorer({
    familyId,
    initialInvitations,
    members,
  });
  return (
    <div className="flex flex-col gap-5">
      {explorer.issued ? (
        <IssuedInvitationNotice issued={explorer.issued} onDismiss={explorer.dismissIssued} />
      ) : null}
      <OwnerInvitationForm members={explorer.members} onIssue={explorer.issueInvitation} />
      <FamilyInvitationList
        invitations={explorer.invitations}
        onRevoke={explorer.revokeInvitation}
        onReissue={explorer.reissueInvitation}
      />
    </div>
  );
}
