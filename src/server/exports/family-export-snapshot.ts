import { createHash } from "node:crypto";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";

export type FamilyExportMember = {
  memberId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  birthMonth: number | null;
  birthDay: number | null;
  deathYear: number | null;
  lifeStatus: string;
  lifeBookColor: string | null;
  occupation: string | null;
  hobbies: string | null;
  catchphrase: string | null;
  likes: string | null;
  dislikes: string | null;
  bio: string | null;
  portraitMediaId: string | null;
  cardImageMediaId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FamilyExportRelationship = {
  relationshipId: string;
  kind: string;
  subtype: string;
  fromMemberId: string;
  toMemberId: string;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
  createdAt: string;
  updatedAt: string;
};

export type FamilyExportMemoryDraft = {
  title: string | null;
  description: string | null;
  eventPrecision: string;
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
  category: string;
  theme: string;
  format: string;
  audienceType: string;
  audienceGroupId: string | null;
  coverMediaId: string | null;
  scenes: Array<{
    mediaId: string;
    position: number;
    text: string | null;
  }>;
  tags: Array<{ memberId: string; createdAt: string }>;
};

export type FamilyExportMemoryPublished = {
  publishedRevision: number;
  title: string;
  description: string | null;
  eventPrecision: string;
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
  category: string;
  theme: string;
  format: string;
  audienceType: string;
  audienceGroupId: string | null;
  coverMediaId: string | null;
  tagMemberIds: string[];
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
  scenes: Array<{
    mediaId: string;
    position: number;
    text: string | null;
  }>;
};

export type FamilyExportMemory = {
  memoryId: string;
  creatorUserId: string;
  status: string;
  archivedFromStatus: string | null;
  statusRevision: number;
  createdAt: string;
  updatedAt: string;
  draft: FamilyExportMemoryDraft | null;
  published: FamilyExportMemoryPublished | null;
};

export type FamilyExportBoardObject = {
  objectId: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  layer: number;
  locked: boolean;
  payload: unknown;
  mediaId: string | null;
  memberId: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type FamilyExportBoard = {
  boardId: string;
  name: string;
  description: string | null;
  theme: string;
  sheetX: number;
  sheetY: number;
  sheetWidth: number;
  sheetHeight: number;
  boardRevision: number;
  spaceRevision: number;
  status: string;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  objects: FamilyExportBoardObject[];
};

export type FamilyExportMedia = {
  mediaId: string;
  type: string;
  purpose: string;
  mimeType: string;
  primaryBytes: number;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  createdAt: string;
  updatedAt: string;
  storageKey: string;
};

export type FamilyExportSnapshot = {
  family: {
    familyId: string;
    name: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
  };
  exportedBy: {
    userId: string;
    username: string | null;
  };
  members: FamilyExportMember[];
  relationships: FamilyExportRelationship[];
  memories: FamilyExportMemory[];
  boards: FamilyExportBoard[];
  media: FamilyExportMedia[];
};

export function computeFamilyExportDigest(snapshot: FamilyExportSnapshot): string {
  return createHash("sha256").update(JSON.stringify(snapshot), "utf8").digest("hex");
}

/**
 * Loads the Family export snapshot filtered to content the requesting actor
 * may currently see (live audience for published/archived editions; draft
 * manage rights for working drafts; no Family Owner group bypass).
 */
export async function loadFamilyExportSnapshot(
  db: PrismaClient,
  params: { actor: User; familyId: string },
): Promise<{ snapshot: FamilyExportSnapshot; digest: string }> {
  const { actor, familyId } = params;
  return db.$transaction(async (tx) => {
    const family = await tx.family.findUnique({
      where: { id: familyId },
      select: {
        id: true,
        name: true,
        timezone: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!family) throw notFoundOrNoAccessError();
    const [membership, groupMemberships, memberRows, relationshipRows, boardRows, memoryRows] =
      await Promise.all([
        tx.membership.findUnique({
          where: { familyId_userId: { familyId, userId: actor.id } },
          select: { roles: true },
        }),
        tx.groupMembership.findMany({
          where: { userId: actor.id, group: { familyId } },
          select: { groupId: true },
        }),
        tx.member.findMany({
          where: { familyId, deletedAt: null },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            nickname: true,
            alias: true,
            birthYear: true,
            birthYearUnknown: true,
            birthMonth: true,
            birthDay: true,
            deathYear: true,
            lifeStatus: true,
            lifeBookColor: true,
            occupation: true,
            hobbies: true,
            catchphrase: true,
            likes: true,
            dislikes: true,
            bio: true,
            portraitMediaId: true,
            cardImageMediaId: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        tx.relationship.findMany({
          where: { familyId, deletedAt: null },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            kind: true,
            subtype: true,
            fromMemberId: true,
            toMemberId: true,
            roleLabel: true,
            startedYear: true,
            endedYear: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        tx.board.findMany({
          where: { familyId },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            name: true,
            description: true,
            theme: true,
            sheetX: true,
            sheetY: true,
            sheetWidth: true,
            sheetHeight: true,
            boardRevision: true,
            spaceRevision: true,
            status: true,
            archivedAt: true,
            createdAt: true,
            updatedAt: true,
            objects: {
              orderBy: [{ layer: "asc" }, { createdAt: "asc" }, { id: "asc" }],
              select: {
                id: true,
                type: true,
                x: true,
                y: true,
                width: true,
                height: true,
                rotation: true,
                layer: true,
                locked: true,
                payload: true,
                mediaId: true,
                memberId: true,
                revision: true,
                createdAt: true,
                updatedAt: true,
              },
            },
          },
        }),
        tx.memory.findMany({
          where: { familyId },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            creatorUserId: true,
            title: true,
            description: true,
            eventPrecision: true,
            eventYear: true,
            eventMonth: true,
            eventDay: true,
            category: true,
            theme: true,
            format: true,
            audienceType: true,
            audienceGroupId: true,
            coverMediaId: true,
            status: true,
            archivedFromStatus: true,
            statusRevision: true,
            publishedRevision: true,
            createdAt: true,
            updatedAt: true,
            scenes: {
              orderBy: [{ position: "asc" }, { id: "asc" }],
              select: { mediaId: true, position: true, text: true },
            },
            tags: {
              orderBy: [{ memberId: "asc" }],
              select: { memberId: true, createdAt: true },
            },
            publishedEdition: {
              select: {
                publishedRevision: true,
                title: true,
                description: true,
                eventPrecision: true,
                eventYear: true,
                eventMonth: true,
                eventDay: true,
                category: true,
                theme: true,
                format: true,
                audienceType: true,
                audienceGroupId: true,
                coverMediaId: true,
                tagMemberIds: true,
                publishedAt: true,
                createdAt: true,
                updatedAt: true,
                scenes: {
                  orderBy: [{ position: "asc" }, { id: "asc" }],
                  select: { mediaId: true, position: true, text: true },
                },
              },
            },
          },
        }),
      ]);
    const visibleGroupIds = new Set(groupMemberships.map((item) => item.groupId));
    const isFamilyOwner = membership?.roles.includes("family_owner") ?? false;
    const inAudience = (audienceType: string, audienceGroupId: string | null): boolean =>
      audienceType === "family" ||
      (audienceGroupId !== null && visibleGroupIds.has(audienceGroupId));
    const activeMemberIds = new Set(memberRows.map((member) => member.id));
    const memories: FamilyExportMemory[] = [];
    for (const memory of memoryRows) {
      const draftVisible =
        memory.creatorUserId === actor.id ||
        (isFamilyOwner && inAudience(memory.audienceType, memory.audienceGroupId));
      const edition = memory.publishedEdition;
      const publishedVisible =
        edition !== null &&
        inAudience(edition.audienceType, edition.audienceGroupId) &&
        (memory.status === "published" ||
          (memory.status === "archived" && memory.archivedFromStatus === "published"));
      if (!draftVisible && !publishedVisible) continue;
      memories.push({
        memoryId: memory.id,
        creatorUserId: memory.creatorUserId,
        status: memory.status,
        archivedFromStatus: memory.archivedFromStatus,
        statusRevision: memory.statusRevision,
        createdAt: memory.createdAt.toISOString(),
        updatedAt: memory.updatedAt.toISOString(),
        draft: draftVisible
          ? {
              title: memory.title,
              description: memory.description,
              eventPrecision: memory.eventPrecision,
              eventYear: memory.eventYear,
              eventMonth: memory.eventMonth,
              eventDay: memory.eventDay,
              category: memory.category,
              theme: memory.theme,
              format: memory.format,
              audienceType: memory.audienceType,
              audienceGroupId: memory.audienceGroupId,
              coverMediaId: memory.coverMediaId,
              scenes: memory.scenes.map((scene) => ({
                mediaId: scene.mediaId,
                position: scene.position,
                text: scene.text,
              })),
              tags: memory.tags.map((tag) => ({
                memberId: tag.memberId,
                createdAt: tag.createdAt.toISOString(),
              })),
            }
          : null,
        published:
          publishedVisible && edition
            ? {
                publishedRevision: edition.publishedRevision,
                title: edition.title,
                description: edition.description,
                eventPrecision: edition.eventPrecision,
                eventYear: edition.eventYear,
                eventMonth: edition.eventMonth,
                eventDay: edition.eventDay,
                category: edition.category,
                theme: edition.theme,
                format: edition.format,
                audienceType: edition.audienceType,
                audienceGroupId: edition.audienceGroupId,
                coverMediaId: edition.coverMediaId,
                tagMemberIds: edition.tagMemberIds
                  .filter((memberId) => activeMemberIds.has(memberId))
                  .sort(),
                publishedAt: edition.publishedAt.toISOString(),
                createdAt: edition.createdAt.toISOString(),
                updatedAt: edition.updatedAt.toISOString(),
                scenes: edition.scenes.map((scene) => ({
                  mediaId: scene.mediaId,
                  position: scene.position,
                  text: scene.text,
                })),
              }
            : null,
      });
    }
    const referencedMediaIds = new Set<string>();
    const addMediaId = (mediaId: string | null): void => {
      if (mediaId) referencedMediaIds.add(mediaId);
    };
    for (const member of memberRows) {
      addMediaId(member.portraitMediaId);
      addMediaId(member.cardImageMediaId);
    }
    for (const memory of memories) {
      addMediaId(memory.draft?.coverMediaId ?? null);
      addMediaId(memory.published?.coverMediaId ?? null);
      for (const scene of memory.draft?.scenes ?? []) addMediaId(scene.mediaId);
      for (const scene of memory.published?.scenes ?? []) addMediaId(scene.mediaId);
    }
    for (const board of boardRows) {
      for (const object of board.objects) addMediaId(object.mediaId);
    }
    const mediaRows =
      referencedMediaIds.size === 0
        ? []
        : await tx.media.findMany({
            where: {
              id: { in: [...referencedMediaIds] },
              familyId,
              status: "ready",
              visibility: "visible",
              consentHold: false,
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            select: {
              id: true,
              type: true,
              purpose: true,
              mimeType: true,
              primaryBytes: true,
              width: true,
              height: true,
              durationSeconds: true,
              createdAt: true,
              updatedAt: true,
              primaryStorageKey: true,
            },
          });
    const snapshot: FamilyExportSnapshot = {
      family: {
        familyId: family.id,
        name: family.name,
        timezone: family.timezone,
        createdAt: family.createdAt.toISOString(),
        updatedAt: family.updatedAt.toISOString(),
      },
      exportedBy: {
        userId: actor.id,
        username: actor.username,
      },
      members: memberRows.map((member) => ({
        memberId: member.id,
        nickname: member.nickname,
        alias: member.alias,
        birthYear: member.birthYear,
        birthYearUnknown: member.birthYearUnknown,
        birthMonth: member.birthMonth,
        birthDay: member.birthDay,
        deathYear: member.deathYear,
        lifeStatus: member.lifeStatus,
        lifeBookColor: member.lifeBookColor,
        occupation: member.occupation,
        hobbies: member.hobbies,
        catchphrase: member.catchphrase,
        likes: member.likes,
        dislikes: member.dislikes,
        bio: member.bio,
        portraitMediaId: member.portraitMediaId,
        cardImageMediaId: member.cardImageMediaId,
        createdAt: member.createdAt.toISOString(),
        updatedAt: member.updatedAt.toISOString(),
      })),
      relationships: relationshipRows.map((relationship) => ({
        relationshipId: relationship.id,
        kind: relationship.kind,
        subtype: relationship.subtype,
        fromMemberId: relationship.fromMemberId,
        toMemberId: relationship.toMemberId,
        roleLabel: relationship.roleLabel,
        startedYear: relationship.startedYear,
        endedYear: relationship.endedYear,
        createdAt: relationship.createdAt.toISOString(),
        updatedAt: relationship.updatedAt.toISOString(),
      })),
      memories,
      boards: boardRows.map((board) => ({
        boardId: board.id,
        name: board.name,
        description: board.description,
        theme: board.theme,
        sheetX: board.sheetX,
        sheetY: board.sheetY,
        sheetWidth: board.sheetWidth,
        sheetHeight: board.sheetHeight,
        boardRevision: board.boardRevision,
        spaceRevision: board.spaceRevision,
        status: board.status,
        archivedAt: board.archivedAt?.toISOString() ?? null,
        createdAt: board.createdAt.toISOString(),
        updatedAt: board.updatedAt.toISOString(),
        objects: board.objects.map((object) => ({
          objectId: object.id,
          type: object.type,
          x: object.x,
          y: object.y,
          width: object.width,
          height: object.height,
          rotation: object.rotation,
          layer: object.layer,
          locked: object.locked,
          payload: object.payload,
          mediaId: object.mediaId,
          memberId: object.memberId,
          revision: object.revision,
          createdAt: object.createdAt.toISOString(),
          updatedAt: object.updatedAt.toISOString(),
        })),
      })),
      media: mediaRows.map((media) => ({
        mediaId: media.id,
        type: media.type,
        purpose: media.purpose,
        mimeType: media.mimeType,
        primaryBytes: media.primaryBytes,
        width: media.width,
        height: media.height,
        durationSeconds: media.durationSeconds,
        createdAt: media.createdAt.toISOString(),
        updatedAt: media.updatedAt.toISOString(),
        storageKey: media.primaryStorageKey,
      })),
    };
    return { snapshot, digest: computeFamilyExportDigest(snapshot) };
  }, DB_TRANSACTION_OPTIONS);
}
