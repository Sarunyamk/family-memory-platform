"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import type { CreateMyPrivacyRequestFormInput, MyPrivacyRequestView } from "../types";
import { requestCreateOwnPrivacyRequest } from "../utils/request-create-own-privacy-request";
import { requestWithdrawOwnPrivacyRequest } from "../utils/request-withdraw-own-privacy-request";

function upsertRequest(
  requests: readonly MyPrivacyRequestView[],
  updated: MyPrivacyRequestView,
): MyPrivacyRequestView[] {
  const exists = requests.some((request) => request.requestId === updated.requestId);
  if (!exists) return [updated, ...requests];
  return requests.map((request) => (request.requestId === updated.requestId ? updated : request));
}

export function useMyPrivacyRequests(params: { initialRequests: readonly MyPrivacyRequestView[] }) {
  const [requests, setRequests] = useState<readonly MyPrivacyRequestView[]>(params.initialRequests);

  async function createRequest(
    input: CreateMyPrivacyRequestFormInput,
  ): Promise<ApiEnvelope<MyPrivacyRequestView>> {
    const envelope = await requestCreateOwnPrivacyRequest({
      input,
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
  ): Promise<ApiEnvelope<MyPrivacyRequestView>> {
    const envelope = await requestWithdrawOwnPrivacyRequest({
      requestId,
      expectedRequestRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setRequests((current) => upsertRequest(current, envelope.data));
    }
    return envelope;
  }

  return { requests, createRequest, withdrawRequest };
}
