import type { PrismaClient, User } from "@/generated/prisma/client";
import {
  compareLifeBookCandidates,
  isLifeBookCandidateAfterCursor,
  toLifeBookCursorPosition,
  toLifeBookMemoryCard,
  type LifeBookMemoryCandidate,
  type LifeBookMemoryCard,
} from "@/domain/life-book/life-book-order";
import type { LifeBookQuery } from "@/domain/schemas/member";
import { isUuid } from "@/lib/validation/is-uuid";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { decodeSignedCursor, encodeSignedCursor } from "@/server/http/signed-cursor";
import { resolveMemoryLifeBookMemories } from "@/server/memories/memory-read";
import { requireFamilyReadAccess } from "./member-access";
import { loadMemberProfileView, type MemberProfileView } from "./member-projection";
import { z } from "zod";

export type LifeBookMemoryResolver = (params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}) => Promise<LifeBookMemoryCandidate[]>;

const lifeBookCursorSchema = z
  .object({
    known: z.boolean(),
    eventYear: z.number().int().nullable(),
    eventMonth: z.number().int().min(1).max(12).nullable(),
    eventDay: z.number().int().min(1).max(31).nullable(),
    createdAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
    memoryId: z.string().uuid(),
  })
  .strict();

let testResolver: LifeBookMemoryResolver | null = null;

/**
 * Resolves published/archived published editions tagged with this Member and
 * visible to the current actor (Family audience or actor's GroupMembership;
 * no Family Owner group bypass). Drafts/unpublished/draft-only archived items
 * are never returned; unavailable source media resolves to placeholders.
 */
export async function resolveLifeBookMemories(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<LifeBookMemoryCandidate[]> {
  if (testResolver) return testResolver(params);
  return resolveMemoryLifeBookMemories(params);
}

export function setLifeBookMemoryResolverForTests(resolver: LifeBookMemoryResolver | null): void {
  testResolver = resolver;
}

export type LifeBookResult = {
  member: MemberProfileView;
  memories: LifeBookMemoryCard[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
};

export async function readLifeBook(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  query: LifeBookQuery;
}): Promise<LifeBookResult> {
  const { db, actor, familyId, memberId, query } = params;
  await requireFamilyReadAccess(db, actor, familyId);
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
  });
  if (!member) throw notFoundOrNoAccessError();

  const limit = query.limit ?? 20;
  const cursorScope = `life-book:${actor.id}:${familyId}:${memberId}`;
  const cursor = query.cursor
    ? decodeSignedCursor(cursorScope, query.cursor, lifeBookCursorSchema)
    : null;

  const [profile, candidates] = await Promise.all([
    loadMemberProfileView({ db, familyId, member }),
    resolveLifeBookMemories({ db, actor, familyId, memberId: member.id }),
  ]);

  const sorted = [...candidates].sort(compareLifeBookCandidates);
  const afterCursor = cursor
    ? sorted.filter((candidate) => isLifeBookCandidateAfterCursor(candidate, cursor))
    : sorted;
  const hasMore = afterCursor.length > limit;
  const page = hasMore ? afterCursor.slice(0, limit) : afterCursor;
  const last = page[page.length - 1];

  return {
    member: profile,
    memories: page.map(toLifeBookMemoryCard),
    pageInfo: {
      nextCursor:
        hasMore && last ? encodeSignedCursor(cursorScope, toLifeBookCursorPosition(last)) : null,
      hasMore,
    },
  };
}
