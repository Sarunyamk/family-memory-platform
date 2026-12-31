"use client";

import { useAdminAccountsExplorer } from "../hooks/use-admin-accounts-explorer";
import type { AdminFamilyOption, AdminInvitationView, AdminUserView } from "../types";
import { AdminCreateUserForm } from "./admin-create-user-form";
import { AdminInvitationForm } from "./admin-invitation-form";
import { AdminInvitationList } from "./admin-invitation-list";
import { AdminUserList } from "./admin-user-list";
import { IssuedInvitationNotice } from "@/components/invitations/issued-invitation-notice";

export function AdminAccountsExplorer({
  initialUsers,
  initialInvitations,
  families,
}: {
  initialUsers: readonly AdminUserView[];
  initialInvitations: readonly AdminInvitationView[];
  families: readonly AdminFamilyOption[];
}) {
  const explorer = useAdminAccountsExplorer({
    initialUsers,
    initialInvitations,
    families,
  });
  return (
    <div className="flex flex-col gap-5">
      {explorer.issued ? (
        <IssuedInvitationNotice issued={explorer.issued} onDismiss={explorer.dismissIssued} />
      ) : null}
      <AdminCreateUserForm onCreate={explorer.createPendingUser} />
      <AdminUserList
        users={explorer.users}
        onUpdateStatus={explorer.updateUserStatus}
        onUpdatePlatformRole={explorer.updatePlatformRole}
      />
      <AdminInvitationForm
        users={explorer.users}
        families={families}
        onIssue={explorer.issueInvitation}
      />
      <AdminInvitationList
        invitations={explorer.invitations}
        onRevoke={explorer.revokeInvitation}
        onReissue={explorer.reissueInvitation}
      />
    </div>
  );
}
