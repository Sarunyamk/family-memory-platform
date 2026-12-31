import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { AccountSessionListData } from "../types";

/** Loads the signed-in user's own active sessions from the account API. */
export function requestAccountSessions(): ReturnType<
  typeof getJsonEnvelope<AccountSessionListData>
> {
  return getJsonEnvelope<AccountSessionListData>("/api/me/sessions");
}
