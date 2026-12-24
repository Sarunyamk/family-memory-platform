import type { MemberLifeStatus } from "@/domain/constants/members";

export type MemberListQueryInput = {
  query?: string;
  generation?: number;
  lifeStatus?: MemberLifeStatus;
  cursor?: string | null;
  limit?: number;
};

export function buildMembersQueryString(input: MemberListQueryInput): string {
  const params = new URLSearchParams();
  const query = input.query?.trim();
  if (query) params.set("query", query);
  if (
    input.generation !== undefined &&
    Number.isInteger(input.generation) &&
    input.generation >= 1
  ) {
    params.set("generation", String(input.generation));
  }
  if (input.lifeStatus) params.set("lifeStatus", input.lifeStatus);
  if (input.cursor) params.set("cursor", input.cursor);
  if (input.limit !== undefined) params.set("limit", String(input.limit));
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}
