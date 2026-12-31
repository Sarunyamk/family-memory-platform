import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { AdminStorageOverview } from "../types";

/** Loads SA-only system/family storage metadata plus recent storage requests. */
export function requestAdminStorageOverview(): ReturnType<
  typeof getJsonEnvelope<AdminStorageOverview>
> {
  return getJsonEnvelope<AdminStorageOverview>("/api/admin/storage");
}
