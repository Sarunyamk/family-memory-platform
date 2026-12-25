"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { MEMBER_DELETION_CONTENT } from "../constants/member-deletion-content";
import { useDeletedMembersRestore } from "../hooks/use-deleted-members-restore";
import type { DeletedMemberRestoreItem } from "../types";

export type DeletedMembersSectionProps = {
  familyId: string;
  treeRevision: number;
  initialDeletedMembers: readonly DeletedMemberRestoreItem[];
};

/**
 * Owner/SA/owning-profile-member restore list. Items intentionally expose only
 * blind metadata (short member id + deletion date) and never nickname/media.
 */
export function DeletedMembersSection({
  familyId,
  treeRevision,
  initialDeletedMembers,
}: DeletedMembersSectionProps) {
  const manager = useDeletedMembersRestore({ familyId, treeRevision, initialDeletedMembers });
  const content = MEMBER_DELETION_CONTENT;
  const hidden = manager.deletedMembers.length === 0 && !manager.notice && !manager.errorMessage;
  const noticeOnly =
    manager.deletedMembers.length === 0 && Boolean(manager.notice) && !manager.errorMessage;

  return hidden ? null : noticeOnly ? (
    <p
      role="status"
      aria-live="polite"
      className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
    >
      {manager.notice}
    </p>
  ) : (
    <section aria-labelledby="deleted-members-heading" className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <h2
            id="deleted-members-heading"
            className="font-serif text-h3 font-semibold text-foreground"
          >
            {content.restoreSectionTitle}
          </h2>
          <CardDescription>{content.restoreSectionDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {manager.errorMessage ? (
            <div
              role="alert"
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft/50 p-3 text-meta text-danger"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="font-semibold">
                  {manager.conflict ? content.conflictTitle : content.restoreErrorTitle}
                </p>
                <p>{manager.errorMessage}</p>
              </div>
              {manager.conflict ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={manager.isRefreshing}
                  onClick={manager.refreshLatest}
                >
                  {manager.isRefreshing ? content.loadingLatest : content.refreshLatest}
                </Button>
              ) : null}
            </div>
          ) : null}
          {manager.notice ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
            >
              {manager.notice}
            </p>
          ) : null}
          {manager.deletedMembers.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {manager.deletedMembers.map((item) => (
                <li
                  key={item.memberId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-soft/70 bg-background/50 p-3"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="font-medium text-foreground">
                      {`${content.deletedItemLabelPrefix}${item.memberId.slice(0, 8)}`}
                    </p>
                    <p className="text-meta text-muted">
                      {`${content.deletedAtPrefix}${item.deletedAtLabel}`}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={manager.fieldsLocked}
                    onClick={() => {
                      void manager.restore(item.memberId);
                    }}
                  >
                    {manager.busyMemberId === item.memberId
                      ? content.restoringAction
                      : content.restoreAction}
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
