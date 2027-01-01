"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  PRIVACY_REQUEST_REQUESTER_KINDS,
  PRIVACY_REQUEST_STATES,
  PRIVACY_REQUEST_TYPES,
  type PrivacyRequestRequesterKind,
  type PrivacyRequestState,
  type PrivacyRequestType,
} from "@/domain/constants/privacy";
import {
  PRIVACY_REQUEST_STATE_META,
  PRIVACY_REQUEST_TYPE_LABELS,
} from "@/lib/constants/privacy-request-status";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import {
  ADMIN_PRIVACY_REQUESTS_CONTENT,
  ADMIN_PRIVACY_REQUEST_REQUESTER_KIND_LABELS,
} from "../constants/admin-privacy-requests-content";
import { useAdminPrivacyRequestsExplorer } from "../hooks/use-admin-privacy-requests-explorer";
import type { AdminPrivacyRequestPageInfo, AdminPrivacyRequestView } from "../types";
import { AdminPrivacyRequestCard } from "./admin-privacy-request-card";

export function AdminPrivacyRequestsExplorer({
  initialRequests,
  initialPageInfo,
}: {
  initialRequests: readonly AdminPrivacyRequestView[];
  initialPageInfo: AdminPrivacyRequestPageInfo;
}) {
  const explorer = useAdminPrivacyRequestsExplorer({ initialRequests, initialPageInfo });
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [explorer.successMessage]);

  return (
    <div className="flex flex-col gap-5">
      {explorer.successMessage ? (
        <p
          ref={successRef}
          id="admin-privacy-requests-success"
          role="status"
          tabIndex={-1}
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {explorer.successMessage}
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle as="h2">{ADMIN_PRIVACY_REQUESTS_CONTENT.filtersTitle}</CardTitle>
          <CardDescription>{ADMIN_PRIVACY_REQUESTS_CONTENT.filtersDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <form
            className="flex flex-col gap-3"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void explorer.applyFilters();
            }}
          >
            <div className="grid gap-3 md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-privacy-filter-state"
                  className="text-label font-medium text-foreground"
                >
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.filterStateLabel}
                </label>
                <select
                  id="admin-privacy-filter-state"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={explorer.draftState}
                  disabled={explorer.filtering}
                  onChange={(event) =>
                    explorer.setDraftState(event.target.value as "" | PrivacyRequestState)
                  }
                >
                  <option value="">{ADMIN_PRIVACY_REQUESTS_CONTENT.filterAllStates}</option>
                  {PRIVACY_REQUEST_STATES.map((state) => (
                    <option key={state} value={state}>
                      {PRIVACY_REQUEST_STATE_META[state].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-privacy-filter-type"
                  className="text-label font-medium text-foreground"
                >
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.filterTypeLabel}
                </label>
                <select
                  id="admin-privacy-filter-type"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={explorer.draftType}
                  disabled={explorer.filtering}
                  onChange={(event) =>
                    explorer.setDraftType(event.target.value as "" | PrivacyRequestType)
                  }
                >
                  <option value="">{ADMIN_PRIVACY_REQUESTS_CONTENT.filterAllTypes}</option>
                  {PRIVACY_REQUEST_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {PRIVACY_REQUEST_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-privacy-filter-requester-kind"
                  className="text-label font-medium text-foreground"
                >
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.filterRequesterKindLabel}
                </label>
                <select
                  id="admin-privacy-filter-requester-kind"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={explorer.draftRequesterKind}
                  disabled={explorer.filtering}
                  onChange={(event) =>
                    explorer.setDraftRequesterKind(
                      event.target.value as "" | PrivacyRequestRequesterKind,
                    )
                  }
                >
                  <option value="">{ADMIN_PRIVACY_REQUESTS_CONTENT.filterAllRequesterKinds}</option>
                  {PRIVACY_REQUEST_REQUESTER_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {ADMIN_PRIVACY_REQUEST_REQUESTER_KIND_LABELS[kind]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={explorer.filtering}>
                {explorer.filtering
                  ? ADMIN_PRIVACY_REQUESTS_CONTENT.loadingLabel
                  : ADMIN_PRIVACY_REQUESTS_CONTENT.applyFiltersLabel}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={explorer.filtering}
                onClick={() => {
                  void explorer.resetFilters();
                }}
              >
                {ADMIN_PRIVACY_REQUESTS_CONTENT.resetFiltersLabel}
              </Button>
            </div>
          </form>
          {explorer.filterError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-2 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{ADMIN_PRIVACY_REQUESTS_CONTENT.filterErrorTitle}</p>
              <p>{explorer.filterError}</p>
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={explorer.filtering}
                  onClick={explorer.retryFilters}
                >
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.retryButtonLabel}
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle as="h2">{ADMIN_PRIVACY_REQUESTS_CONTENT.listTitle}</CardTitle>
          <CardDescription>{ADMIN_PRIVACY_REQUESTS_CONTENT.listDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {explorer.requests.length === 0 ? (
            <EmptyState
              title={ADMIN_PRIVACY_REQUESTS_CONTENT.listEmptyTitle}
              description={ADMIN_PRIVACY_REQUESTS_CONTENT.listEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {explorer.requests.map((request) => (
                <li key={request.requestId}>
                  <AdminPrivacyRequestCard
                    request={request}
                    onUpdated={explorer.replaceRequest}
                    onSuccess={explorer.announceSuccess}
                  />
                </li>
              ))}
            </ul>
          )}
          {explorer.loadMoreError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/40 bg-danger-soft/40 px-3 py-2 text-meta font-medium text-danger"
            >
              <span>
                {`${ADMIN_PRIVACY_REQUESTS_CONTENT.loadMoreErrorPrefix}${explorer.loadMoreError}`}
              </span>
              <Button
                type="button"
                variant="secondary"
                disabled={explorer.loadMorePending}
                onClick={() => {
                  void explorer.loadMore();
                }}
              >
                {ADMIN_PRIVACY_REQUESTS_CONTENT.retryButtonLabel}
              </Button>
            </div>
          ) : null}
          {explorer.pageInfo.hasMore ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                disabled={explorer.loadMorePending}
                onClick={() => {
                  void explorer.loadMore();
                }}
              >
                {explorer.loadMorePending
                  ? ADMIN_PRIVACY_REQUESTS_CONTENT.loadMorePendingLabel
                  : ADMIN_PRIVACY_REQUESTS_CONTENT.loadMoreLabel}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
