"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_CUSTODY_CONTENT } from "../constants/member-custody-content";
import { useMemberCustodyManager } from "../hooks/use-member-custody-manager";
import type { MemberCustodyData } from "../types";
import {
  filterAddableHelperCandidates,
  filterCustodianCandidates,
  formatCustodyUserLabel,
  isConfirmHelperSelected,
  isConfirmSelectionChanged,
  resolveConfirmHelperSelection,
} from "../utils/member-custody-form";

export type MemberCustodyManagerProps = {
  familyId: string;
  memberId: string;
  custody: MemberCustodyData;
};

/**
 * Profile helper and pre-owner custodian manager. Viewers allowed by the
 * existing helpers API see the list; owner/custodian/Super Admin can manage
 * helpers, owner/Super Admin confirm helpers after owner binding, and only
 * platform Super Admin can reassign the custodian before owner binding.
 */
export function MemberCustodyManager({ familyId, memberId, custody }: MemberCustodyManagerProps) {
  const manager = useMemberCustodyManager({ familyId, memberId, custody });
  const content = MEMBER_CUSTODY_CONTENT;
  const addableCandidates = filterAddableHelperCandidates({
    users: custody.familyUsers,
    helpers: manager.helpers,
  });
  const custodianCandidates = filterCustodianCandidates({
    users: custody.familyUsers,
    custodianUserId: manager.custodian?.userId ?? null,
  });
  const confirmSelection = resolveConfirmHelperSelection(manager.helpers, manager.confirmOverrides);
  const confirmHasChanges = isConfirmSelectionChanged(manager.helpers, confirmSelection);

  return (
    <section
      aria-labelledby="member-custody-manager-heading"
      className="flex flex-col gap-4 rounded-[22px] border border-gold-soft/70 bg-surface/95 p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2
            id="member-custody-manager-heading"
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

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gold-soft/60 bg-background/40 p-3">
        <span className="text-meta text-muted">{content.ownershipLabel}</span>
        <Badge tone={custody.ownerLinked ? "success" : "neutral"}>
          {custody.ownerLinked ? content.ownershipLinkedLabel : content.ownershipUnlinkedLabel}
        </Badge>
        {custody.canManageCustodian ? (
          <span className="text-meta text-ink-2">
            {`${content.custodianLabel}: ${manager.custodian ? manager.custodian.displayName : content.custodianNone}`}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-gold-soft/60 bg-background/40 p-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-serif text-h3 font-semibold text-foreground">
            {content.helpersTitle}
          </h3>
          <p className="text-meta text-muted">{content.helpersDescription}</p>
        </div>

        {!custody.ownerLinked && custody.canManageHelpers ? (
          <p className="text-meta text-ink-2">{content.helperUnconfirmedNote}</p>
        ) : null}

        {manager.helpers.length === 0 ? (
          <p className="text-meta text-muted">{content.helpersEmpty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {manager.helpers.map((helper) => {
              const removing = manager.pendingRemoveHelper?.userId === helper.userId;
              return (
                <li
                  key={helper.userId}
                  className="flex flex-col gap-2 rounded-xl border border-gold-soft/60 bg-surface/90 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="break-words font-medium text-foreground">
                        {helper.displayName}
                      </p>
                      {helper.username && helper.username !== helper.displayName ? (
                        <p className="break-words text-meta text-muted">{helper.username}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={helper.status === "active" ? "success" : "warning"}>
                        {helper.status === "active"
                          ? content.helperStatusActive
                          : content.helperStatusSuspended}
                      </Badge>
                      {helper.userStatus === "inactive" ? (
                        <Badge tone="neutral">{content.inactiveUserLabel}</Badge>
                      ) : null}
                    </div>
                  </div>
                  {helper.status === "suspended" ? (
                    <p className="text-meta text-ink-2">{content.helperSuspendedHint}</p>
                  ) : null}
                  {custody.canManageHelpers ? (
                    removing ? (
                      <div
                        role="alert"
                        className="flex flex-col gap-2 rounded-xl border border-danger/40 bg-danger-soft/40 p-3 text-meta text-ink-2"
                      >
                        <p className="font-semibold text-foreground">
                          {content.removeConfirmTitle}
                        </p>
                        <p>
                          {`${content.removeConfirmPrefix}${helper.displayName}${content.removeConfirmSuffix}`}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="danger"
                            disabled={manager.fieldsLocked}
                            onClick={() => {
                              void manager.confirmRemoveHelper();
                            }}
                          >
                            {manager.busyAction === "remove"
                              ? content.removingAction
                              : content.removeConfirmAction}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={manager.busy}
                            onClick={manager.cancelRemoveConfirm}
                          >
                            {content.cancelAction}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={manager.fieldsLocked}
                          onClick={() => manager.openRemoveConfirm(helper)}
                        >
                          {content.removeHelperAction}
                        </Button>
                      </div>
                    )
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {custody.canManageHelpers && !custody.ownerLinked ? (
          <p className="text-meta text-ink-2">{content.confirmHelpersUnavailable}</p>
        ) : null}

        {custody.canManageHelpers ? (
          <div className="flex flex-col gap-2">
            <label
              htmlFor="member-custody-add-helper"
              className="text-label font-medium text-foreground"
            >
              {content.addHelperLabel}
            </label>
            {addableCandidates.length === 0 ? (
              <p className="text-meta text-muted">{content.addHelperNoCandidates}</p>
            ) : (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <select
                      id="member-custody-add-helper"
                      value={manager.addUserId}
                      disabled={manager.fieldsLocked}
                      onChange={(event) => manager.updateAddUserId(event.target.value)}
                      className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                    >
                      <option value="">{content.addHelperPlaceholder}</option>
                      {addableCandidates.map((user) => (
                        <option key={user.userId} value={user.userId}>
                          {formatCustodyUserLabel(user)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    type="button"
                    disabled={manager.fieldsLocked || manager.addUserId === ""}
                    onClick={() => {
                      void manager.submitAddHelper();
                    }}
                  >
                    {manager.busyAction === "add"
                      ? content.addingHelperAction
                      : content.addHelperAction}
                  </Button>
                </div>
                <p className="text-meta text-muted">{content.addHelperHint}</p>
              </>
            )}
          </div>
        ) : null}
      </div>

      {custody.canConfirmHelpers && manager.helpers.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-gold-soft/60 bg-background/40 p-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-serif text-h3 font-semibold text-foreground">
              {content.confirmHelpersTitle}
            </h3>
            <p className="text-meta text-muted">{content.confirmHelpersDescription}</p>
          </div>
          <ul className="flex flex-col gap-2">
            {manager.helpers.map((helper) => {
              const checked = isConfirmHelperSelected(helper, manager.confirmOverrides);
              return (
                <li key={helper.userId}>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-gold-soft/60 bg-surface/90 px-3 py-2 text-meta text-ink-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={manager.fieldsLocked}
                      onChange={() => manager.toggleConfirmHelper(helper.userId)}
                      className="size-5 shrink-0 accent-primary"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="break-words font-medium text-foreground">
                        {helper.displayName}
                      </span>
                      <span className="text-muted">
                        {helper.status === "active"
                          ? content.confirmHelperStatusActive
                          : content.confirmHelperStatusSuspended}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div>
            <Button
              type="button"
              disabled={manager.fieldsLocked || !confirmHasChanges}
              onClick={() => {
                void manager.submitConfirmHelpers();
              }}
            >
              {manager.busyAction === "confirm"
                ? content.confirmingHelpersAction
                : content.confirmHelpersAction}
            </Button>
          </div>
        </div>
      ) : null}

      {custody.canManageCustodian ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-gold-soft/60 bg-background/40 p-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-serif text-h3 font-semibold text-foreground">
              {content.custodianSectionTitle}
            </h3>
            <p className="text-meta text-muted">{content.custodianHint}</p>
          </div>
          {custody.ownerLinked ? (
            <p className="text-meta text-ink-2">{content.custodianOwnerLocked}</p>
          ) : custodianCandidates.length === 0 ? (
            <p className="text-meta text-muted">{content.custodianNoCandidates}</p>
          ) : (
            <>
              <p className="text-meta text-ink-2">
                {`${content.custodianLabel}: ${manager.custodian ? manager.custodian.displayName : content.custodianNone}`}
              </p>
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="member-custody-custodian"
                  className="text-label font-medium text-foreground"
                >
                  {content.custodianSelectLabel}
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <select
                      id="member-custody-custodian"
                      value={manager.custodianUserId}
                      disabled={manager.fieldsLocked}
                      onChange={(event) => manager.updateCustodianUserId(event.target.value)}
                      className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                    >
                      <option value="">{content.custodianSelectPlaceholder}</option>
                      {custodianCandidates.map((user) => (
                        <option key={user.userId} value={user.userId}>
                          {formatCustodyUserLabel(user)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button
                    type="button"
                    disabled={manager.fieldsLocked || manager.custodianUserId === ""}
                    onClick={() => {
                      void manager.submitCustodian();
                    }}
                  >
                    {manager.busyAction === "custodian"
                      ? content.custodianSavingAction
                      : content.custodianAction}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
