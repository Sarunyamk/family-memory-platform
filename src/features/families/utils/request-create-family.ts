import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { CreatedFamilyResult } from "../types";

export function requestCreateFamily(params: {
  input: { name: string; timezone: string };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<CreatedFamilyResult>> {
  return sendJsonEnvelope<CreatedFamilyResult>({
    url: "/api/families",
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
