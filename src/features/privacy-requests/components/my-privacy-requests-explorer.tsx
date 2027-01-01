"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PRIVACY_REQUESTS_CONTENT } from "../constants/privacy-requests-content";
import { useMyPrivacyRequests } from "../hooks/use-my-privacy-requests";
import type { MyPrivacyRequestView } from "../types";
import { PrivacyRequestCard } from "./privacy-request-card";
import { PrivacyRequestCreateCard } from "./privacy-request-create-card";

export function MyPrivacyRequestsExplorer({
  initialRequests,
}: {
  initialRequests: readonly MyPrivacyRequestView[];
}) {
  const privacyRequests = useMyPrivacyRequests({ initialRequests });
  return (
    <div className="flex flex-col gap-5">
      <PrivacyRequestCreateCard onCreate={privacyRequests.createRequest} />
      <Card>
        <CardHeader>
          <CardTitle as="h2">{PRIVACY_REQUESTS_CONTENT.listTitle}</CardTitle>
          <CardDescription>{PRIVACY_REQUESTS_CONTENT.listDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {privacyRequests.requests.length === 0 ? (
            <EmptyState
              title={PRIVACY_REQUESTS_CONTENT.listEmptyTitle}
              description={PRIVACY_REQUESTS_CONTENT.listEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {privacyRequests.requests.map((request) => (
                <li key={request.requestId}>
                  <PrivacyRequestCard
                    request={request}
                    onWithdraw={privacyRequests.withdrawRequest}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
