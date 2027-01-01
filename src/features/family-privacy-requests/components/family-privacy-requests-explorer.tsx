"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FAMILY_PRIVACY_REQUESTS_CONTENT } from "../constants/family-privacy-requests-content";
import { useFamilyPrivacyRequests } from "../hooks/use-family-privacy-requests";
import type { FamilyPrivacyMemberOption, FamilyPrivacyRequestView } from "../types";
import { FamilyPrivacyRequestCard } from "./family-privacy-request-card";
import { FamilyPrivacyRequestCreateCard } from "./family-privacy-request-create-card";

export function FamilyPrivacyRequestsExplorer({
  familyId,
  initialRequests,
  members,
}: {
  familyId: string;
  initialRequests: readonly FamilyPrivacyRequestView[];
  members: readonly FamilyPrivacyMemberOption[];
}) {
  const privacyRequests = useFamilyPrivacyRequests({ familyId, initialRequests });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [successMessage]);

  return (
    <div className="flex flex-col gap-5">
      {successMessage ? (
        <p
          ref={successRef}
          id="family-privacy-requests-success"
          role="status"
          tabIndex={-1}
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {successMessage}
        </p>
      ) : null}
      <FamilyPrivacyRequestCreateCard members={members} onCreate={privacyRequests.createRequest} />
      <Card>
        <CardHeader>
          <CardTitle as="h2">{FAMILY_PRIVACY_REQUESTS_CONTENT.listTitle}</CardTitle>
          <CardDescription>{FAMILY_PRIVACY_REQUESTS_CONTENT.listDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {privacyRequests.requests.length === 0 ? (
            <EmptyState
              title={FAMILY_PRIVACY_REQUESTS_CONTENT.listEmptyTitle}
              description={FAMILY_PRIVACY_REQUESTS_CONTENT.listEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {privacyRequests.requests.map((request) => (
                <li key={request.requestId}>
                  <FamilyPrivacyRequestCard
                    request={request}
                    onTriage={privacyRequests.triageRequest}
                    onWithdraw={privacyRequests.withdrawRequest}
                    onSuccess={setSuccessMessage}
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
