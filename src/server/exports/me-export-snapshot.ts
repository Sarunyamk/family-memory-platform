import { createHash } from "node:crypto";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";

export type UserExportAccount = {
  userId: string;
  username: string | null;
  displayUsername: string | null;
  name: string;
  email: string;
  status: string;
  platformRole: string | null;
  accountRevision: number;
  createdAt: string;
  updatedAt: string;
};

export type UserExportOwnedMember = {
  memberId: string;
  familyId: string;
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
  createdAt: string;
  updatedAt: string;
};

export type UserExportMemoryScene = {
  mediaId: string;
  position: number;
  text: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UserExportMemoryTag = {
  memberId: string;
  createdAt: string;
};

export type UserExportMemory = {
  memoryId: string;
  familyId: string;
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
  status: string;
  archivedFromStatus: string | null;
  archivedAt: string | null;
  draftRevision: number;
  publishedRevision: number | null;
  statusRevision: number;
  createdAt: string;
  updatedAt: string;
  scenes: UserExportMemoryScene[];
  tags: UserExportMemoryTag[];
};

export type UserExportBoardObject = {
  objectId: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  layer: number;
  locked: boolean;
  payload: Prisma.JsonValue;
  mediaId: string | null;
  memberId: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type UserExportBoard = {
  boardId: string;
  familyId: string;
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
  objects: UserExportBoardObject[];
};

export type UserExportMedia = {
  mediaId: string;
  familyId: string | null;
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

export type UserExportSnapshot = {
  account: UserExportAccount;
  ownedMembers: UserExportOwnedMember[];
  memories: UserExportMemory[];
  boards: UserExportBoard[];
  media: UserExportMedia[];
};

export function computeUserExportDigest(snapshot: UserExportSnapshot): string {
  return createHash("sha256").update(JSON.stringify(snapshot), "utf8").digest("hex");
}

/**
 * Loads the requester's own account/profile/content snapshot for a User export.
 * Other users' content, hidden/consent-held media, and auth secrets are excluded.
 */
export async function loadUserExportSnapshot(
  db: PrismaClient,
  actorUserId: string,
): Promise<{ snapshot: UserExportSnapshot; digest: string }> {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: actorUserId },
      select: {
        id: true,
        username: true,
        displayUsername: true,
        name: true,
        email: true,
        status: true,
        platformRole: true,
        accountRevision: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) throw notFoundOrNoAccessError();
    const [ownedMembers, memories, boards, mediaRows] = await Promise.all([
      tx.member.findMany({
        where: { ownerUserId: actorUserId, deletedAt: null },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          familyId: true,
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
          createdAt: true,
          updatedAt: true,
        },
      }),
      tx.memory.findMany({
        where: { creatorUserId: actorUserId },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          familyId: true,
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
          archivedAt: true,
          draftRevision: true,
          publishedRevision: true,
          statusRevision: true,
          createdAt: true,
          updatedAt: true,
          scenes: {
            orderBy: [{ position: "asc" }, { id: "asc" }],
            select: {
              mediaId: true,
              position: true,
              text: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          tags: {
            orderBy: [{ memberId: "asc" }],
            select: { memberId: true, createdAt: true },
          },
        },
      }),
      tx.board.findMany({
        where: { creatorUserId: actorUserId },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          familyId: true,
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
            where: { creatorUserId: actorUserId },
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
      tx.media.findMany({
        where: {
          uploaderId: actorUserId,
          status: "ready",
          visibility: "visible",
          consentHold: false,
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          familyId: true,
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
      }),
    ]);
    const snapshot: UserExportSnapshot = {
      account: {
        userId: user.id,
        username: user.username,
        displayUsername: user.displayUsername,
        name: user.name,
        email: user.email,
        status: user.status,
        platformRole: user.platformRole,
        accountRevision: user.accountRevision,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
      ownedMembers: ownedMembers.map((member) => ({
        memberId: member.id,
        familyId: member.familyId,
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
        createdAt: member.createdAt.toISOString(),
        updatedAt: member.updatedAt.toISOString(),
      })),
      memories: memories.map((memory) => ({
        memoryId: memory.id,
        familyId: memory.familyId,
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
        status: memory.status,
        archivedFromStatus: memory.archivedFromStatus,
        archivedAt: memory.archivedAt?.toISOString() ?? null,
        draftRevision: memory.draftRevision,
        publishedRevision: memory.publishedRevision,
        statusRevision: memory.statusRevision,
        createdAt: memory.createdAt.toISOString(),
        updatedAt: memory.updatedAt.toISOString(),
        scenes: memory.scenes.map((scene) => ({
          mediaId: scene.mediaId,
          position: scene.position,
          text: scene.text,
          createdAt: scene.createdAt.toISOString(),
          updatedAt: scene.updatedAt.toISOString(),
        })),
        tags: memory.tags.map((tag) => ({
          memberId: tag.memberId,
          createdAt: tag.createdAt.toISOString(),
        })),
      })),
      boards: boards.map((board) => ({
        boardId: board.id,
        familyId: board.familyId,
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
        familyId: media.familyId,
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
    return { snapshot, digest: computeUserExportDigest(snapshot) };
  }, DB_TRANSACTION_OPTIONS);
}
