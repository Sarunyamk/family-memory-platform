"use client";

import { useAdminAccountsExplorer } from "../hooks/use-admin-accounts-explorer";
import type {
  AdminFamilyOption,
  AdminInvitationView,
  AdminRecoveryView,
  AdminUserView,
} from "../types";
import { AdminCreateUserForm } from "./admin-create-user-form";
import { AdminInvitationForm } from "./admin-invitation-form";
import { AdminInvitationList } from "./admin-invitation-list";
import { AdminRecoveryList } from "./admin-recovery-list";
import { AdminUserList } from "./admin-user-list";
import { IssuedInvitationNotice } from "@/components/invitations/issued-invitation-notice";
import { IssuedRecoveryNotice } from "./issued-recovery-notice";

export function AdminAccountsExplorer({
  initialUsers,
  initialInvitations,
  initialRecoveries,
  families,
}: {
  initialUsers: readonly AdminUserView[];
  initialInvitations: readonly AdminInvitationView[];
  initialRecoveries: readonly AdminRecoveryView[];
  families: readonly AdminFamilyOption[];
}) {
  const explorer = useAdminAccountsExplorer({
    initialUsers,
    initialInvitations,
    initialRecoveries,
    families,
  });
  return (
    <div className="flex flex-col gap-5">
      {explorer.issued ? (
        <IssuedInvitationNotice issued={explorer.issued} onDismiss={explorer.dismissIssued} />
      ) : null}
      {explorer.issuedRecovery ? (
        <IssuedRecoveryNotice
          issued={explorer.issuedRecovery}
          onDismiss={explorer.dismissIssuedRecovery}
        />
      ) : null}
      <AdminCreateUserForm onCreate={explorer.createPendingUser} />
      <AdminUserList
        users={explorer.users}
        onUpdateStatus={explorer.updateUserStatus}
        onUpdatePlatformRole={explorer.updatePlatformRole}
        onIssueRecovery={explorer.issueRecovery}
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
      <AdminRecoveryList
        recoveries={explorer.recoveries}
        onRevoke={explorer.revokeRecovery}
        onReissue={explorer.reissueRecovery}
      />
    </div>
  );
}
