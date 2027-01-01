import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MyExportView } from "../types";

export function requestCreateMyExport(params: {
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MyExportView>> {
  return sendJsonEnvelope<MyExportView>({
    url: "/api/me/exports",
    method: "POST",
    body: {},
    idempotencyKey: params.idempotencyKey,
  });
}
