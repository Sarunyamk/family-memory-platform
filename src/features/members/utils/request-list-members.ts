import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { MemberListResponseData } from "../types";
import { buildMembersQueryString, type MemberListQueryInput } from "./build-members-query-string";

export async function requestListMembers(
  familyId: string,
  input: MemberListQueryInput,
): Promise<ApiEnvelope<MemberListResponseData>> {
  const query = buildMembersQueryString(input);
  return getJsonEnvelope<MemberListResponseData>(
    `/api/families/${encodeURIComponent(familyId)}/members${query}`,
  );
}
