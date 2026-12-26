import type { MemberImageKind } from "../types";

export function isMemberImageArrivalActive(params: {
  arrivedKind: MemberImageKind | null;
  kind: MemberImageKind;
  hasImage: boolean;
}): boolean {
  return params.hasImage && params.arrivedKind === params.kind;
}
