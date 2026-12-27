"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MEMBER_SIBLING_ORDER_CONTENT } from "../constants/member-sibling-order-content";
import { useMemberSiblingOrder } from "../hooks/use-member-sibling-order";
import type { MemberSiblingOrderGroupView } from "../types";
import {
  applySiblingOrderToChildren,
  formatSiblingOrderMemberLabel,
  formatSiblingOrderParentsLabel,
} from "../utils/member-sibling-order";

export type MemberSiblingOrderManagerProps = {
  familyId: string;
  memberId: string;
  treeRevision: number;
  groups: MemberSiblingOrderGroupView[];
};

/**
 * List-based sibling/child order manager for graph managers. Uses up/down
 * buttons (no drag) and saves an exact permutation for one parent set at a
 * time through the existing sibling-order API.
 */
export function MemberSiblingOrderManager({
  familyId,
  memberId,
  treeRevision,
  groups,
}: MemberSiblingOrderManagerProps) {
  const manager = useMemberSiblingOrder({ familyId, treeRevision, groups });
  const content = MEMBER_SIBLING_ORDER_CONTENT;

  return (
    <section
      aria-labelledby="member-sibling-order-heading"
      className="flex flex-col gap-4 rounded-[22px] border border-gold-soft/70 bg-surface/95 p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2
            id="member-sibling-order-heading"
            className="font-serif text-h2 font-semibold text-foreground"
          >
            {content.sectionTitle}
          </h2>
          <p className="text-body text-ink-2">{content.sectionDescription}</p>
        </div>
        <AtteeMascot size="sm" state={manager.mascotState} className="h-20 w-auto shrink-0" />
      </div>

      {manager.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-start justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft/50 p-3 text-meta text-danger"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="font-semibold">
              {manager.conflict ? content.conflictTitle : content.errorTitle}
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
          className="our-notice-reveal rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {manager.notice}
        </p>
      ) : null}

      <p className="text-meta text-muted">{content.sectionHint}</p>

      {manager.groups.length === 0 ? (
        <p className="text-meta text-muted">{content.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {manager.groups.map((group) => {
            const pendingIds = manager.pendingOrders[group.parentSetKey];
            const savedIds = group.childMembers.map((child) => child.memberId);
            const orderedChildren = applySiblingOrderToChildren(
              group.childMembers,
              pendingIds ?? savedIds,
            );
            const dirty = Boolean(pendingIds);
            const savingThis = manager.savingGroupKey === group.parentSetKey;
            return (
              <li
                key={group.parentSetKey}
                className="flex flex-col gap-3 rounded-2xl border border-gold-soft/60 bg-background/40 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className="font-serif text-h3 font-semibold text-foreground">
                      {group.memberIsChild ? content.childGroupTitle : content.parentGroupTitle}
                    </h3>
                    <p className="break-words text-meta text-muted">
                      {`${content.parentsLabelPrefix}${formatSiblingOrderParentsLabel(group.parentMembers)}`}
                    </p>
                  </div>
                  {dirty ? <Badge tone="warning">{content.pendingBadge}</Badge> : null}
                </div>

                {group.storedRevision === null ? (
                  <p className="text-meta text-muted">{content.defaultOrderHint}</p>
                ) : null}

                <ol className="flex flex-col gap-2">
                  {orderedChildren.map((child, index) => {
                    const childLabel = formatSiblingOrderMemberLabel(child);
                    return (
                      <li
                        key={child.memberId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-soft/60 bg-surface/90 p-2.5"
                      >
                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                          <Badge tone="neutral">{`${content.orderNumberPrefix}${index + 1}`}</Badge>
                          <span className="min-w-0 break-words text-body font-medium text-foreground">
                            {childLabel}
                          </span>
                          {child.memberId === memberId ? (
                            <Badge tone="primary">{content.memberBadge}</Badge>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={manager.fieldsLocked || index === 0}
                            aria-label={`${content.moveUpAction}: ${childLabel}`}
                            onClick={() =>
                              manager.moveChild(group.parentSetKey, child.memberId, "up")
                            }
                          >
                            {content.moveUpAction}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={manager.fieldsLocked || index === orderedChildren.length - 1}
                            aria-label={`${content.moveDownAction}: ${childLabel}`}
                            onClick={() =>
                              manager.moveChild(group.parentSetKey, child.memberId, "down")
                            }
                          >
                            {content.moveDownAction}
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                {dirty ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={manager.fieldsLocked}
                      onClick={() => {
                        void manager.saveGroupOrder(group.parentSetKey);
                      }}
                    >
                      {savingThis ? content.savingOrderAction : content.saveOrderAction}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={manager.busy}
                      onClick={() => manager.resetGroupOrder(group.parentSetKey)}
                    >
                      {content.cancelEditAction}
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
