import { isMemoryRetagBlocked } from "@/domain/memories/tag-guard";

export type ViewerOwnedMember = {
  memberId: string;
  nickname: string;
};

export type ViewerMemoryTagGuard = {
  memberId: string;
  selfUntaggedAt: Date | null;
  reconsentedAt: Date | null;
};

export type ViewerMemoryTagActions = {
  selfUntagMembers: ViewerOwnedMember[];
  pendingTagConsents: ViewerOwnedMember[];
};

/**
 * Splits the viewer's owned Members into those currently shown as tagged on
 * the Memory (eligible for self-untag) and those whose earlier self-untag
 * still blocks re-tagging until fresh consent is granted.
 */
export function resolveViewerTagActions(params: {
  ownedMembers: ReadonlyArray<ViewerOwnedMember>;
  visibleTagMemberIds: ReadonlyArray<string>;
  guards: ReadonlyArray<ViewerMemoryTagGuard>;
}): ViewerMemoryTagActions {
  const tagIds = new Set(params.visibleTagMemberIds);
  const blockedIds = new Set(
    params.guards
      .filter((guard) =>
        isMemoryRetagBlocked({
          selfUntaggedAt: guard.selfUntaggedAt,
          reconsentedAt: guard.reconsentedAt,
        }),
      )
      .map((guard) => guard.memberId),
  );
  return {
    selfUntagMembers: params.ownedMembers.filter((member) => tagIds.has(member.memberId)),
    pendingTagConsents: params.ownedMembers.filter((member) => blockedIds.has(member.memberId)),
  };
}
