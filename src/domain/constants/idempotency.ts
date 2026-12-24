export const IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";

export const IDEMPOTENCY_POLICY = {
  keyRegex: /^[A-Za-z0-9_-]{22,128}$/,
  leaseSeconds: 60,
  ttlMs: {
    K1: 24 * 60 * 60 * 1000,
    K2: 7 * 24 * 60 * 60 * 1000,
  },
} as const;

export const IDEMPOTENCY_ACTIONS = {
  createPendingUser: "admin.users.create",
  issueAdminInvitation: "admin.invitations.issue",
  revokeAdminInvitation: "admin.invitations.revoke",
  reissueAdminInvitation: "admin.invitations.reissue",
  issueOwnerInvitation: "families.invitations.issue",
  revokeFamilyInvitation: "families.invitations.revoke",
  reissueFamilyInvitation: "families.invitations.reissue",
  createFamily: "families.create",
  updateFamily: "families.update",
  updateMembershipRoles: "families.memberships.updateRoles",
  removeFamilyMembership: "families.memberships.remove",
  addFamilyOwner: "families.owners.add",
  removeFamilyOwner: "families.owners.remove",
  setCapabilityOverride: "families.capabilityOverrides.set",
  deleteCapabilityOverride: "families.capabilityOverrides.delete",
  issueCreationGrant: "families.creationGrants.issue",
  revokeCreationGrant: "families.creationGrants.revoke",
  createGroup: "families.groups.create",
  updateGroup: "families.groups.update",
  deleteGroup: "families.groups.delete",
  addGroupMembership: "families.groups.memberships.add",
  updateGroupMembership: "families.groups.memberships.update",
  removeGroupMembership: "families.groups.memberships.remove",
  assignGroupOwner: "families.groups.owner.assign",
  leaveGroup: "families.groups.leave",
  updateUserStatus: "admin.users.status",
  updatePlatformRole: "admin.users.platformRole",
  mediaUploadComplete: "media.uploads.complete",
  mediaUploadCancel: "media.uploads.cancel",
  mediaUploadRetry: "media.uploads.retry",
} as const;
