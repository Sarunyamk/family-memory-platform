import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedRecoveryData } from "../types";

export function requestReissueAdminRecovery(params: {
  recoveryId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<IssuedRecoveryData>> {
  return sendJsonEnvelope<IssuedRecoveryData>({
    url: `/api/admin/recovery/${encodeURIComponent(params.recoveryId)}/reissue`,
    method: "POST",
    idempotencyKey: params.idempotencyKey,
  });
}
