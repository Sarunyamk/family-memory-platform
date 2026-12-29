import type { BoardObject, Media, Member, Prisma } from "@/generated/prisma/client";
import type {
  BoardImageObjectPayloadView,
  BoardMemberTagPayloadView,
  BoardObjectCropView,
  BoardObjectImageSlotView,
  BoardObjectView,
  BoardStickyObjectPayloadView,
  BoardStickerPayloadView,
  BoardTextObjectPayloadView,
} from "@/domain/schemas/board-object";
import type { DbClient } from "@/server/families/family-access";
import { loadBoardObjectReactionStates } from "./board-object-reactions";
import { boardCreatorSelect, type BoardCreatorRow } from "./board-projection";

type BoardObjectWithCreator = BoardObject & { creator: BoardCreatorRow };

type MediaStateRow = Pick<
  Media,
  "id" | "type" | "status" | "visibility" | "consentHold" | "width" | "height"
>;

type MemberTagRow = Pick<
  Member,
  "id" | "familyId" | "nickname" | "alias" | "portraitMediaId" | "cardImageMediaId" | "deletedAt"
>;

function asRecord(value: Prisma.JsonValue): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function projectCrop(raw: unknown): BoardObjectCropView | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  if (
    typeof record.x === "number" &&
    typeof record.y === "number" &&
    typeof record.width === "number" &&
    typeof record.height === "number"
  ) {
    return {
      x: record.x,
      y: record.y,
      width: record.width,
      height: record.height,
    };
  }
  return null;
}

function isUsableImageMedia(media: MediaStateRow | undefined): media is MediaStateRow {
  return (
    !!media &&
    media.type === "image" &&
    media.status === "ready" &&
    media.visibility === "visible" &&
    !media.consentHold
  );
}

function placeholderImageSlot(
  reason: BoardObjectImageSlotView["reason"],
): BoardObjectImageSlotView {
  return { mediaId: null, placeholder: true, reason, width: null, height: null };
}

function projectImageSlot(media: MediaStateRow | undefined): BoardObjectImageSlotView {
  if (!media) return placeholderImageSlot("not_ready");
  if (media.visibility === "hidden") return placeholderImageSlot("hidden");
  if (media.consentHold) return placeholderImageSlot("consent_hold");
  if (media.status !== "ready" || media.type !== "image") {
    return placeholderImageSlot("not_ready");
  }
  return {
    mediaId: media.id,
    placeholder: false,
    reason: null,
    width: media.width,
    height: media.height,
  };
}

function resolveMemberImageSlot(
  member: MemberTagRow,
  mediaMap: ReadonlyMap<string, MediaStateRow>,
): BoardObjectImageSlotView {
  const cardMediaId = member.cardImageMediaId;
  const portraitMediaId = member.portraitMediaId;
  const cardRow = cardMediaId ? mediaMap.get(cardMediaId) : undefined;
  if (cardMediaId && isUsableImageMedia(cardRow)) {
    return projectImageSlot(cardRow);
  }
  const portraitRow = portraitMediaId ? mediaMap.get(portraitMediaId) : undefined;
  if (portraitMediaId && isUsableImageMedia(portraitRow)) {
    return projectImageSlot(portraitRow);
  }
  if (cardMediaId) return projectImageSlot(cardRow);
  if (portraitMediaId) return projectImageSlot(portraitRow);
  return { mediaId: null, placeholder: false, reason: null, width: null, height: null };
}

function projectMemberTagPayload(
  member: MemberTagRow | undefined,
  mediaMap: ReadonlyMap<string, MediaStateRow>,
): BoardMemberTagPayloadView {
  if (!member || member.deletedAt !== null) {
    return {
      member: {
        memberId: null,
        nickname: null,
        alias: null,
        image: null,
        placeholder: true,
        reason: "deleted",
      },
    };
  }
  return {
    member: {
      memberId: member.id,
      nickname: member.nickname,
      alias: member.alias,
      image: resolveMemberImageSlot(member, mediaMap),
      placeholder: false,
      reason: null,
    },
  };
}

function projectStickerPayload(raw: unknown): BoardStickerPayloadView {
  const record =
    raw !== null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  return {
    stickerAssetId: typeof record.stickerAssetId === "string" ? record.stickerAssetId : "",
  };
}

/**
 * Loads committed Board objects with current source projections: Media and
 * Member data are resolved now, never copied into the object payload. Hidden
 * or unready media and deleted Members become placeholders without leaking
 * source/thumbnail/profile details.
 */
export async function loadBoardObjectViews(params: {
  db: DbClient;
  familyId: string;
  boardId: string;
  viewerUserId: string;
  objectIds?: readonly string[];
}): Promise<BoardObjectView[]> {
  const { db, familyId, boardId, viewerUserId, objectIds } = params;
  const rows = (await db.boardObject.findMany({
    where: {
      boardId,
      ...(objectIds ? { id: { in: [...objectIds] } } : {}),
      board: { familyId },
    },
    include: { creator: { select: boardCreatorSelect } },
    orderBy: [{ layer: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  })) as BoardObjectWithCreator[];
  if (rows.length === 0) return [];

  const memberIds = [
    ...new Set(
      rows
        .filter((row) => row.type === "member_tag" && row.memberId)
        .map((row) => row.memberId as string),
    ),
  ];
  const members =
    memberIds.length > 0
      ? await db.member.findMany({
          where: { id: { in: memberIds }, familyId },
          select: {
            id: true,
            familyId: true,
            nickname: true,
            alias: true,
            portraitMediaId: true,
            cardImageMediaId: true,
            deletedAt: true,
          },
        })
      : [];
  const memberMap = new Map(members.map((member) => [member.id, member]));

  const mediaIds = new Set<string>();
  for (const row of rows) {
    if (row.type === "image" && row.mediaId) mediaIds.add(row.mediaId);
  }
  for (const member of members) {
    if (member.portraitMediaId) mediaIds.add(member.portraitMediaId);
    if (member.cardImageMediaId) mediaIds.add(member.cardImageMediaId);
  }
  const mediaRows =
    mediaIds.size > 0
      ? await db.media.findMany({
          where: { id: { in: [...mediaIds] }, familyId },
          select: {
            id: true,
            type: true,
            status: true,
            visibility: true,
            consentHold: true,
            width: true,
            height: true,
          },
        })
      : [];
  const mediaMap = new Map(mediaRows.map((media) => [media.id, media]));
  const reactionStates = await loadBoardObjectReactionStates({
    db,
    familyId,
    objectIds: rows.map((row) => row.id),
    viewerUserId,
  });

  return rows.map((row): BoardObjectView => {
    const payload = asRecord(row.payload);
    const base = {
      objectId: row.id,
      boardId: row.boardId,
      creatorUserId: row.creatorUserId,
      creator: {
        userId: row.creator.id,
        displayName: row.creator.username ?? row.creator.displayUsername ?? "ผู้ใช้",
      },
      transform: {
        x: row.x,
        y: row.y,
        width: row.width,
        height: row.height,
        rotation: row.rotation,
      },
      layer: row.layer,
      locked: row.locked,
      revision: row.revision,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };

    if (row.type === "image") {
      const imagePayload: BoardImageObjectPayloadView = {
        media: projectImageSlot(row.mediaId ? mediaMap.get(row.mediaId) : undefined),
        crop: projectCrop(payload.crop),
      };
      return {
        ...base,
        type: "image",
        payload: imagePayload,
        reactions: reactionStates.get(row.id) ?? {
          objectId: row.id,
          viewerReaction: null,
          likeCount: 0,
          dislikeCount: 0,
          likedBy: [],
          dislikedBy: [],
        },
      };
    }
    if (row.type === "text") {
      const textPayload: BoardTextObjectPayloadView = {
        text: typeof payload.text === "string" ? payload.text : "",
        color: typeof payload.color === "string" ? payload.color : "#000000",
        fontSize: typeof payload.fontSize === "number" ? payload.fontSize : 16,
      };
      return {
        ...base,
        type: "text",
        payload: textPayload,
        reactions: reactionStates.get(row.id) ?? {
          objectId: row.id,
          viewerReaction: null,
          likeCount: 0,
          dislikeCount: 0,
          likedBy: [],
          dislikedBy: [],
        },
      };
    }
    if (row.type === "sticky") {
      const stickyPayload: BoardStickyObjectPayloadView = {
        text: typeof payload.text === "string" ? payload.text : "",
        backgroundColor:
          typeof payload.backgroundColor === "string" ? payload.backgroundColor : "#fff7cc",
        textColor: typeof payload.textColor === "string" ? payload.textColor : "#000000",
        fontSize: typeof payload.fontSize === "number" ? payload.fontSize : 16,
      };
      return {
        ...base,
        type: "sticky",
        payload: stickyPayload,
        reactions: reactionStates.get(row.id) ?? {
          objectId: row.id,
          viewerReaction: null,
          likeCount: 0,
          dislikeCount: 0,
          likedBy: [],
          dislikedBy: [],
        },
      };
    }
    if (row.type === "member_tag") {
      return {
        ...base,
        type: "member_tag",
        payload: projectMemberTagPayload(
          row.memberId ? memberMap.get(row.memberId) : undefined,
          mediaMap,
        ),
        reactions: reactionStates.get(row.id) ?? {
          objectId: row.id,
          viewerReaction: null,
          likeCount: 0,
          dislikeCount: 0,
          likedBy: [],
          dislikedBy: [],
        },
      };
    }
    return {
      ...base,
      type: "sticker",
      payload: projectStickerPayload(row.payload),
      reactions: null,
    };
  });
}
