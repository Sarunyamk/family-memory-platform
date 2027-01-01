"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import type { CreateFamilyPrivacyRequestFormInput, FamilyPrivacyRequestView } from "../types";
import { requestCreateFamilyPrivacyRequest } from "../utils/request-create-family-privacy-request";
import { requestTriageFamilyPrivacyRequest } from "../utils/request-triage-family-privacy-request";
import { requestWithdrawFamilyPrivacyRequest } from "../utils/request-withdraw-family-privacy-request";

function upsertRequest(
  requests: readonly FamilyPrivacyRequestView[],
  updated: FamilyPrivacyRequestView,
): FamilyPrivacyRequestView[] {
  const exists = requests.some((request) => request.requestId === updated.requestId);
  if (!exists) return [updated, ...requests];
  return requests.map((request) => (request.requestId === updated.requestId ? updated : request));
}

export function useFamilyPrivacyRequests(params: {
  familyId: string;
  initialRequests: readonly FamilyPrivacyRequestView[];
}) {
  const { familyId } = params;
  const [requests, setRequests] = useState<readonly FamilyPrivacyRequestView[]>(
    params.initialRequests,
  );

  async function createRequest(
    input: CreateFamilyPrivacyRequestFormInput,
  ): Promise<ApiEnvelope<FamilyPrivacyRequestView>> {
    const envelope = await requestCreateFamilyPrivacyRequest({
      familyId,
      input,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setRequests((current) => upsertRequest(current, envelope.data));
    }
    return envelope;
  }

  async function triageRequest(
    requestId: string,
    expectedRequestRevision: number,
  ): Promise<ApiEnvelope<FamilyPrivacyRequestView>> {
    const envelope = await requestTriageFamilyPrivacyRequest({
      familyId,
      requestId,
      expectedRequestRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setRequests((current) => upsertRequest(current, envelope.data));
    }
    return envelope;
  }

  async function withdrawRequest(
    requestId: string,
    expectedRequestRevision: number,
  ): Promise<ApiEnvelope<FamilyPrivacyRequestView>> {
    const envelope = await requestWithdrawFamilyPrivacyRequest({
      familyId,
      requestId,
      expectedRequestRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setRequests((current) => upsertRequest(current, envelope.data));
    }
    return envelope;
  }

  return { requests, createRequest, triageRequest, withdrawRequest };
}
