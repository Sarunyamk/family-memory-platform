"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { QuotaFeature } from "@/domain/constants/quotas";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { QUOTA_CONTENT, QUOTA_FEATURE_LABELS } from "../constants/quotas-content";
import type { DirectAdjustQuotaResult, FamilyQuotasView, QuotaMemberOption } from "../types";
import { QuotaAdjustRow } from "./quota-adjust-row";
import { QuotaFeatureList } from "./quota-feature-list";

export function QuotaMemberManager({
  members,
  selectedMemberId,
  selectedQuotas,
  loading,
  loadError,
  onSelectMember,
  onRetry,
  onAdjustQuota,
}: {
  members: readonly QuotaMemberOption[];
  selectedMemberId: string;
  selectedQuotas: FamilyQuotasView | null;
  loading: boolean;
  loadError: string | null;
  onSelectMember: (memberId: string) => void;
  onRetry: () => void;
  onAdjustQuota: (
    userId: string,
    feature: QuotaFeature,
    ceiling: number,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<DirectAdjustQuotaResult>>;
}) {
  const [adjustNotice, setAdjustNotice] = useState<string | null>(null);
  const selectedUsername =
    members.find((member) => member.userId === selectedMemberId)?.username ?? selectedMemberId;

  function handleAdjusted(result: DirectAdjustQuotaResult): void {
    setAdjustNotice(
      `${QUOTA_CONTENT.adjustSuccessPrefix}${QUOTA_FEATURE_LABELS[result.quota.feature]}${QUOTA_CONTENT.adjustSuccessSuffix}${
        result.closedRequest ? QUOTA_CONTENT.adjustClosedRequestSuffix : ""
      }`,
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{QUOTA_CONTENT.memberQuotasCardTitle}</CardTitle>
        <CardDescription>{QUOTA_CONTENT.memberQuotasCardDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex max-w-md flex-col gap-1.5">
          <label htmlFor="quota-manager-member" className="text-label font-medium text-foreground">
            {QUOTA_CONTENT.managerMemberLabel}
          </label>
          <select
            id="quota-manager-member"
            className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
            value={selectedMemberId}
            disabled={loading}
            onChange={(event) => {
              setAdjustNotice(null);
              onSelectMember(event.target.value);
            }}
          >
            <option value="">{QUOTA_CONTENT.managerMemberPlaceholder}</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.username}
              </option>
            ))}
          </select>
        </div>
        {loading ? (
          <p role="status" className="text-meta text-muted">
            {QUOTA_CONTENT.managerLoading}
          </p>
        ) : loadError ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft/40 p-3 text-meta"
          >
            <p className="font-semibold text-danger">{QUOTA_CONTENT.managerLoadErrorTitle}</p>
            <p className="font-medium text-danger">{loadError}</p>
            <Button type="button" variant="secondary" onClick={onRetry}>
              {QUOTA_CONTENT.managerRetryLabel}
            </Button>
          </div>
        ) : selectedQuotas ? (
          <div className="flex flex-col gap-4">
            <h3 className="font-serif text-label font-semibold text-foreground">
              {`${QUOTA_CONTENT.managerQuotasHeadingPrefix}${selectedUsername}`}
            </h3>
            <QuotaFeatureList quotas={selectedQuotas.quotas} />
            {adjustNotice ? (
              <p
                role="status"
                className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
              >
                {adjustNotice}
              </p>
            ) : null}
            <ul className="flex flex-col gap-3">
              {selectedQuotas.quotas.map((quota) => (
                <li key={`${selectedQuotas.userId}-${quota.feature}-${quota.revision}`}>
                  <QuotaAdjustRow
                    userId={selectedQuotas.userId}
                    quota={quota}
                    onAdjust={(feature, ceiling, expectedRevision) =>
                      onAdjustQuota(selectedQuotas.userId, feature, ceiling, expectedRevision)
                    }
                    onAdjusted={handleAdjusted}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-meta text-muted">{QUOTA_CONTENT.managerMemberPrompt}</p>
        )}
      </CardContent>
    </Card>
  );
}
