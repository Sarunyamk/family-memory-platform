"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { MEMBER_DELETION_CONTENT } from "../constants/member-deletion-content";
import { useMemberDelete } from "../hooks/use-member-delete";

export type MemberDeleteSectionProps = {
  familyId: string;
  memberId: string;
  memberNickname: string;
  treeRevision: number;
};

/**
 * Profile danger-zone delete control for graph managers. Two-step confirm;
 * blocks when the member is a tree root and offers refresh after revision
 * conflicts. Deletion is soft and blind-restorable within 30 days.
 */
export function MemberDeleteSection({
  familyId,
  memberId,
  memberNickname,
  treeRevision,
}: MemberDeleteSectionProps) {
  const manager = useMemberDelete({ familyId, memberId, treeRevision });
  const content = MEMBER_DELETION_CONTENT;
  const errorTitle = manager.conflict ? content.conflictTitle : content.errorTitle;

  return (
    <section
      aria-labelledby="member-delete-heading"
      className="flex flex-col gap-4 rounded-[22px] border border-danger/30 bg-surface/95 p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2
            id="member-delete-heading"
            className="font-serif text-h2 font-semibold text-foreground"
          >
            {content.deleteSectionTitle}
          </h2>
          <p className="text-body text-ink-2">{content.deleteSectionDescription}</p>
        </div>
        <AtteeMascot size="sm" state={manager.mascotState} className="h-20 w-auto shrink-0" />
      </div>

      {manager.confirming ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-danger/40 bg-danger-soft/40 p-3 text-meta text-ink-2"
        >
          <p className="font-semibold text-foreground">{content.confirmTitle}</p>
          <p>
            {`${content.confirmDescriptionPrefix}${memberNickname}${content.confirmDescriptionSuffix}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="danger"
              disabled={manager.fieldsLocked}
              onClick={() => {
                void manager.confirmDelete();
              }}
            >
              {manager.busy ? content.deletingAction : content.confirmAction}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={manager.busy}
              onClick={manager.cancelConfirm}
            >
              {content.cancelAction}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            type="button"
            variant="danger"
            disabled={manager.fieldsLocked}
            onClick={manager.openConfirm}
          >
            {content.deleteButton}
          </Button>
        </div>
      )}

      {manager.errorMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft/50 p-3 text-meta text-danger"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="font-semibold">{errorTitle}</p>
            <p>{manager.errorMessage}</p>
            {manager.treeRootBlocked ? (
              <div className="flex flex-col gap-1">
                <p>{content.treeRootBlockedHint}</p>
                <div>
                  <ButtonLink href={`/families/${familyId}/tree`} variant="secondary">
                    {content.goToTree}
                  </ButtonLink>
                </div>
              </div>
            ) : null}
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
    </section>
  );
}
