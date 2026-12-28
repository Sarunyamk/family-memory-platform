import type { Member, PrismaClient, User } from "@/generated/prisma/client";
import { MEMBER_AUDIT_ACTIONS, MEMBER_IMAGE_REFERENCE_BY_KIND } from "@/domain/constants/members";
import { memberMatchesSearchQuery } from "@/domain/members/profile-rules";
import { resolveMemberBirthDateState } from "@/domain/members/birth-date";
import type {
  CreateMemberInput,
  ListMembersQuery,
  UpdateMemberProfileInput,
} from "@/domain/schemas/member";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { ApiError } from "@/server/http/api-error";
import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import {
  duplicateNicknameConfirmRequiredError,
  forbiddenError,
  notFoundOrNoAccessError,
  validationFailedError,
} from "@/server/http/api-errors";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "@/server/http/time-id-cursor";
import {
  memberActorRoleSummary,
  requireFamilyReadAccess,
  requireGraphManagerAccess,
  requireProfileEditPermission,
} from "./member-access";
import { assertProfileMediaEligible } from "./member-media-eligibility";
import { loadActiveFamilyGraph } from "./member-graph";
import {
  loadMediaStateMap,
  loadMemberProfileView,
  projectMemberProfile,
  type MemberProfileView,
} from "./member-projection";

export function profileRevisionConflictError(latest: MemberProfileView): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.revisionConflict,
    message: API_ERROR_MESSAGES.revisionConflict,
    details: { latest },
  });
}

export async function listMembers(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ListMembersQuery;
}): Promise<{
  members: MemberProfileView[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
}> {
  const { db, actor, familyId, query } = params;
  await requireFamilyReadAccess(db, actor, familyId);
  const graph = await loadActiveFamilyGraph(db, familyId);
  const limit = query.limit ?? 20;
  const cursorScope = [
    "members",
    actor.id,
    familyId,
    query.query ?? "*",
    query.generation ?? "*",
    query.lifeStatus ?? "*",
  ].join(":");
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;

  let filtered = graph.members.filter((member) => {
    if (query.lifeStatus && member.lifeStatus !== query.lifeStatus) return false;
    if (query.generation !== undefined) {
      const generation = graph.generationStates.get(member.id);
      if ((generation?.effectiveGeneration ?? 1) !== query.generation) return false;
    }
    if (query.query && !memberMatchesSearchQuery(member, query.query)) return false;
    return true;
  });

  if (cursor) {
    filtered = filtered.filter((member) => {
      const diff = member.createdAt.getTime() - cursor.createdAt.getTime();
      if (diff !== 0) return diff > 0;
      return member.id > cursor.id;
    });
  }

  const hasMore = filtered.length > limit;
  const page = hasMore ? filtered.slice(0, limit) : filtered;
  const last = page[page.length - 1];
  const mediaMap = await loadMediaStateMap(
    db,
    page.flatMap((member) => [member.portraitMediaId, member.cardImageMediaId]),
  );
  return {
    members: page.map((member) =>
      projectMemberProfile({
        member,
        generation: graph.generationStates.get(member.id) ?? {
          effectiveGeneration: 1,
          computedGeneration: 1,
          hasOverride: false,
          conflict: false,
        },
        mediaMap,
      }),
    ),
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeTimeIdCursor(cursorScope, { createdAt: last.createdAt, id: last.id })
          : null,
      hasMore,
    },
  };
}

export async function listMemberGenerationOptions(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
}): Promise<number[]> {
  const { db, actor, familyId } = params;
  await requireFamilyReadAccess(db, actor, familyId);
  const graph = await loadActiveFamilyGraph(db, familyId);
  const generations = new Set<number>();
  for (const member of graph.members) {
    generations.add(graph.generationStates.get(member.id)?.effectiveGeneration ?? 1);
  }
  return [...generations].sort((a, b) => a - b);
}

export async function getMember(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<MemberProfileView> {
  const { db, actor, familyId, memberId } = params;
  await requireFamilyReadAccess(db, actor, familyId);
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
  });
  if (!member) throw notFoundOrNoAccessError();
  return loadMemberProfileView({ db, familyId, member });
}

export async function createMember(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: CreateMemberInput;
  requestId: string;
}): Promise<MemberProfileView & { treeRevision: number }> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireGraphManagerAccess(tx, actor, familyId);

    const duplicate = await tx.member.findFirst({
      where: {
        familyId,
        deletedAt: null,
        nickname: { equals: input.nickname, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (duplicate && !input.confirmDuplicateNickname) {
      throw duplicateNicknameConfirmRequiredError();
    }

    const portraitMediaId = input.portraitMediaId ?? null;
    const cardImageMediaId = input.cardImageMediaId ?? null;
    if (portraitMediaId) {
      await assertProfileMediaEligible({
        db: tx,
        familyId,
        mediaId: portraitMediaId,
      });
    }
    if (cardImageMediaId) {
      await assertProfileMediaEligible({
        db: tx,
        familyId,
        mediaId: cardImageMediaId,
      });
    }

    const birthResolution = resolveMemberBirthDateState(
      { birthYear: null, birthYearUnknown: true, birthMonth: null, birthDay: null },
      {
        birthYear: input.birthYear,
        birthYearUnknown: input.birthYearUnknown,
        birthMonth: input.birthMonth,
        birthDay: input.birthDay,
      },
    );
    if (!birthResolution.ok) {
      throw validationFailedError([{ field: birthResolution.field, code: birthResolution.code }]);
    }
    const birthState = birthResolution.state;
    const deathYear = input.deathYear ?? null;
    if (
      typeof birthState.birthYear === "number" &&
      typeof deathYear === "number" &&
      deathYear < birthState.birthYear
    ) {
      throw validationFailedError([{ field: "deathYear", code: "BEFORE_BIRTH_YEAR" }]);
    }

    const member = await tx.member.create({
      data: {
        familyId,
        nickname: input.nickname,
        alias: input.alias ?? null,
        birthYear: birthState.birthYear,
        birthYearUnknown: birthState.birthYearUnknown,
        birthMonth: birthState.birthMonth,
        birthDay: birthState.birthDay,
        deathYear,
        lifeStatus: input.lifeStatus ?? "unknown",
        lifeBookColor: input.lifeBookColor ?? null,
        occupation: input.occupation ?? null,
        hobbies: input.hobbies ?? null,
        catchphrase: input.catchphrase ?? null,
        likes: input.likes ?? null,
        dislikes: input.dislikes ?? null,
        bio: input.bio ?? null,
        portraitMediaId,
        cardImageMediaId,
        ownerUserId: null,
        custodianUserId: access.membership ? access.membership.userId : null,
        createdByUserId: actor.id,
        profileRevision: 1,
        custodyRevision: 1,
      },
    });

    if (portraitMediaId) {
      await tx.mediaReference.create({
        data: {
          mediaId: portraitMediaId,
          ownerType: MEMBER_IMAGE_REFERENCE_BY_KIND.portrait.ownerType,
          ownerId: member.id,
          slotKey: MEMBER_IMAGE_REFERENCE_BY_KIND.portrait.slotKey,
        },
      });
    }
    if (cardImageMediaId) {
      await tx.mediaReference.create({
        data: {
          mediaId: cardImageMediaId,
          ownerType: MEMBER_IMAGE_REFERENCE_BY_KIND.cardImage.ownerType,
          ownerId: member.id,
          slotKey: MEMBER_IMAGE_REFERENCE_BY_KIND.cardImage.slotKey,
        },
      });
    }

    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });

    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.memberCreate,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        profileRevision: member.profileRevision,
        custodyRevision: member.custodyRevision,
        treeRevisionBefore: family.treeRevision - 1,
        treeRevisionAfter: family.treeRevision,
        birthYearUnknown: member.birthYearUnknown,
        lifeStatus: member.lifeStatus,
        hasPortrait: portraitMediaId !== null,
        hasCardImage: cardImageMediaId !== null,
      },
    });

    const view = await loadMemberProfileView({ db: tx, familyId, member });
    return { ...view, treeRevision: family.treeRevision };
  }, DB_TRANSACTION_OPTIONS);
}

type ProfileUpdateFields = {
  nickname?: string;
  alias?: string | null;
  birthYear?: number | null;
  birthYearUnknown?: boolean;
  birthMonth?: number | null;
  birthDay?: number | null;
  deathYear?: number | null;
  lifeStatus?: "living" | "deceased" | "unknown";
  lifeBookColor?: string | null;
  occupation?: string | null;
  hobbies?: string | null;
  catchphrase?: string | null;
  likes?: string | null;
  dislikes?: string | null;
  bio?: string | null;
};

export async function updateMemberProfile(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  input: UpdateMemberProfileInput;
  requestId: string;
}): Promise<MemberProfileView> {
  const { db, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `member-profile:${memberId}`);
    const member = await tx.member.findFirst({
      where: { id: memberId, familyId, deletedAt: null },
    });
    if (!member) throw notFoundOrNoAccessError();
    const permission = await requireProfileEditPermission({
      db: tx,
      actor,
      familyId,
      member,
    });

    if (member.profileRevision !== input.expectedProfileRevision) {
      const latest = await loadMemberProfileView({ db: tx, familyId, member });
      throw profileRevisionConflictError(latest);
    }

    const birthResolution = resolveMemberBirthDateState(
      {
        birthYear: member.birthYear,
        birthYearUnknown: member.birthYearUnknown,
        birthMonth: member.birthMonth,
        birthDay: member.birthDay,
      },
      {
        birthYear: input.birthYear,
        birthYearUnknown: input.birthYearUnknown,
        birthMonth: input.birthMonth,
        birthDay: input.birthDay,
      },
    );
    if (!birthResolution.ok) {
      throw validationFailedError([{ field: birthResolution.field, code: birthResolution.code }]);
    }
    const deathYear = input.deathYear !== undefined ? input.deathYear : member.deathYear;
    if (
      typeof birthResolution.state.birthYear === "number" &&
      typeof deathYear === "number" &&
      deathYear < birthResolution.state.birthYear
    ) {
      throw validationFailedError([{ field: "deathYear", code: "BEFORE_BIRTH_YEAR" }]);
    }

    const next: Required<Omit<ProfileUpdateFields, "nickname">> & { nickname: string } = {
      nickname: input.nickname ?? member.nickname,
      alias: input.alias !== undefined ? input.alias : member.alias,
      birthYear: birthResolution.state.birthYear,
      birthYearUnknown: birthResolution.state.birthYearUnknown,
      birthMonth: birthResolution.state.birthMonth,
      birthDay: birthResolution.state.birthDay,
      deathYear,
      lifeStatus: input.lifeStatus ?? (member.lifeStatus as MemberProfileView["lifeStatus"]),
      lifeBookColor: input.lifeBookColor !== undefined ? input.lifeBookColor : member.lifeBookColor,
      occupation: input.occupation !== undefined ? input.occupation : member.occupation,
      hobbies: input.hobbies !== undefined ? input.hobbies : member.hobbies,
      catchphrase: input.catchphrase !== undefined ? input.catchphrase : member.catchphrase,
      likes: input.likes !== undefined ? input.likes : member.likes,
      dislikes: input.dislikes !== undefined ? input.dislikes : member.dislikes,
      bio: input.bio !== undefined ? input.bio : member.bio,
    };

    const changedFields: string[] = [];
    for (const key of Object.keys(next) as Array<keyof typeof next>) {
      if (next[key] !== member[key]) changedFields.push(key);
    }
    if (changedFields.length === 0) {
      return loadMemberProfileView({ db: tx, familyId, member });
    }

    const updated = await tx.member.update({
      where: { id: member.id },
      data: {
        ...next,
        profileRevision: { increment: 1 },
      },
    });

    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.profileUpdate,
      actorUserId: actor.id,
      actorRoleSummary: `profile_${permission.role}`,
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields: changedFields,
        profileRevisionBefore: member.profileRevision,
        profileRevisionAfter: updated.profileRevision,
      },
    });

    return loadMemberProfileView({ db: tx, familyId, member: updated });
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertMemberReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  requireGraphManager?: boolean;
}): Promise<void> {
  const { db, actor, familyId, memberId, requireGraphManager = false } = params;
  if (requireGraphManager) {
    await requireGraphManagerAccess(db, actor, familyId);
  } else {
    await requireFamilyReadAccess(db, actor, familyId);
  }
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
    select: { id: true },
  });
  if (!member) throw notFoundOrNoAccessError();
}

export async function assertMemberProfileEditReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<void> {
  const { db, actor, familyId, memberId } = params;
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
  });
  if (!member) throw notFoundOrNoAccessError();
  const permission = await requireProfileEditPermission({ db, actor, familyId, member });
  if (!permission) throw forbiddenError();
}

export async function assertMemberReadReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
}): Promise<void> {
  await requireFamilyReadAccess(params.db, params.actor, params.familyId);
}

export type { Member };
