"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import { useQuotaExplorer } from "../hooks/use-quota-explorer";
import type {
  FamilyQuotasView,
  QuotaMemberOption,
  QuotaRequestListData,
  StoragePoolView,
  StorageRequestListData,
} from "../types";
import { FamilyStorageCard } from "./family-storage-card";
import { FamilyStorageRequestSection } from "./family-storage-request-section";
import { OwnQuotaRequests } from "./own-quota-requests";
import { QuotaFeatureList } from "./quota-feature-list";
import { QuotaManagerSection } from "./quota-manager-section";
import { QuotaRequestForm } from "./quota-request-form";

export function QuotaExplorer({
  familyId,
  actorId,
  isSuperAdmin,
  canRequestStorage,
  canManage,
  initialOwnQuotas,
  initialOwnRequests,
  initialManagerRequests,
  storage,
  storageRequests,
  members,
}: {
  familyId: string;
  actorId: string;
  isSuperAdmin: boolean;
  canRequestStorage: boolean;
  canManage: boolean;
  initialOwnQuotas: FamilyQuotasView | null;
  initialOwnRequests: QuotaRequestListData;
  initialManagerRequests: QuotaRequestListData;
  storage: StoragePoolView;
  storageRequests: StorageRequestListData;
  members: readonly QuotaMemberOption[];
}) {
  const explorer = useQuotaExplorer({
    familyId,
    actorId,
    canManage,
    initialOwnQuotas,
    initialOwnRequests,
    initialManagerRequests,
  });
  return (
    <div className="flex flex-col gap-5">
      {explorer.ownQuotas ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle as="h2">{QUOTA_CONTENT.ownTitle}</CardTitle>
              <CardDescription>{QUOTA_CONTENT.ownDescription}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <QuotaFeatureList quotas={explorer.ownQuotas.quotas} />
              <div className="flex flex-col gap-1 rounded-lg border border-border bg-background/40 p-3">
                <h3 className="font-serif text-label font-semibold text-foreground">
                  {QUOTA_CONTENT.mediaCapsTitle}
                </h3>
                <p className="text-meta text-ink-2">{QUOTA_CONTENT.mediaCapsDescription}</p>
              </div>
            </CardContent>
          </Card>
          <QuotaRequestForm quotas={explorer.ownQuotas.quotas} onCreate={explorer.createRequest} />
          <OwnQuotaRequests
            requests={explorer.ownRequests}
            pageInfo={explorer.ownPageInfo}
            loadingMore={explorer.ownLoadingMore}
            loadMoreError={explorer.ownLoadMoreError}
            onCancel={explorer.cancelRequest}
            onLoadMore={() => {
              void explorer.loadMoreOwnRequests();
            }}
          />
        </>
      ) : null}
      <FamilyStorageCard storage={storage} isSuperAdmin={isSuperAdmin} />
      {canRequestStorage ? (
        <FamilyStorageRequestSection
          familyId={familyId}
          currentCeilingBytes={storage.ceilingBytes}
          initialRequests={storageRequests.requests}
          initialPageInfo={storageRequests.pageInfo}
        />
      ) : null}
      {canManage ? (
        <QuotaManagerSection
          members={members}
          selectedMemberId={explorer.selectedMemberId}
          selectedQuotas={explorer.selectedQuotas}
          selectedLoading={explorer.selectedLoading}
          selectedLoadError={explorer.selectedLoadError}
          onSelectMember={(memberId) => {
            void explorer.selectMember(memberId);
          }}
          onRetrySelectedMember={() => {
            void explorer.selectMember(explorer.selectedMemberId);
          }}
          onAdjustQuota={explorer.adjustQuota}
          requests={explorer.managerRequests}
          pageInfo={explorer.managerPageInfo}
          loadingMore={explorer.managerLoadingMore}
          loadMoreError={explorer.managerLoadMoreError}
          onLoadMore={() => {
            void explorer.loadMoreManagerRequests();
          }}
          onApprove={explorer.approveRequest}
          onReject={explorer.rejectRequest}
        />
      ) : (
        <p className="text-meta text-muted">{QUOTA_CONTENT.noManageNote}</p>
      )}
    </div>
  );
}
