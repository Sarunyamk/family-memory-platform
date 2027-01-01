import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { CreateMyPrivacyRequestFormInput, MyPrivacyRequestView } from "../types";

export function requestCreateOwnPrivacyRequest(params: {
  input: CreateMyPrivacyRequestFormInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MyPrivacyRequestView>> {
  return sendJsonEnvelope<MyPrivacyRequestView>({
    url: "/api/me/privacy-requests",
    method: "POST",
    body: {
      type: params.input.type,
      ...(params.input.summary ? { summary: params.input.summary } : {}),
    },
    idempotencyKey: params.idempotencyKey,
  });
}
