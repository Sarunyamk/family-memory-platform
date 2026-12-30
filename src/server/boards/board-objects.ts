import type {
  Board,
  BoardObject,
  Member,
  Prisma,
  PrismaClient,
  User,
} from "@/generated/prisma/client";
import {
  BOARD_OBJECT_AUDIT_ACTIONS,
  BOARD_OBJECT_LIMITS,
  BOARD_STICKER_ASPECT_RATIOS,
  type BoardStickerAssetId,
} from "@/domain/constants/board-objects";
import {
  fitReplacementBoardObjectTransform,
  isBoardObjectAspectCompatible,
  isBoardObjectTransformWithinSheet,
  mergeBoardObjectTransformPatch,
  type BoardObjectTransform,
} from "@/domain/boards/board-object-geometry";
import {
  boardObjectPayloadUpdateSchemaForType,
  type BoardObjectView,
  type CreateBoardObjectInput,
  type ReplaceBoardObjectMediaInput,
  type UpdateBoardObjectInput,
} from "@/domain/schemas/board-object";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import {
  notFoundOrNoAccessError,
  objectLockedError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { enqueueBoardRoomOutboxEvent } from "@/server/realtime/board-room-outbox";
import { z } from "zod";
import { assertBoardActive, boardActorRoleSummary, loadBoardOrThrow } from "./board-access";
import { assertBoardImageMediaEligible } from "./board-media-eligibility";
import { requireManagedBoardObject } from "./board-object-access";
import { loadBoardObjectViews } from "./board-object-projection";

export const BOARD_OBJECT_IMAGE_REFERENCE_SLOT = "image";

type BoardObjectTransaction = Prisma.TransactionClient;

async function loadBoardObjectViewOrThrow(params: {
  db: DbClient;
  familyId: string;
  boardId: string;
  objectId: string;
  viewerUserId: string;
}): Promise<BoardObjectView> {
  const views = await loadBoardObjectViews({
    db: params.db,
    familyId: params.familyId,
    boardId: params.boardId,
    viewerUserId: params.viewerUserId,
    objectIds: [params.objectId],
  });
  const view = views[0];
  if (!view) throw notFoundOrNoAccessError();
  return view;
}

function transformFromObject(object: BoardObject): BoardObjectTransform {
  return {
    x: object.x,
    y: object.y,
    width: object.width,
    height: object.height,
    rotation: object.rotation,
  };
}

function mediaAspectRatio(
  media: { width: number | null; height: number | null } | null,
): number | null {
  if (!media || media.width === null || media.height === null) return null;
  if (media.width <= 0 || media.height <= 0) return null;
  return media.width / media.height;
}

function assertGeometryValid(params: {
  transform: BoardObjectTransform;
  board: Pick<Board, "sheetWidth" | "sheetHeight">;
  aspectRatio: number | null;
  field?: string;
}): void {
  const field = params.field ?? "transform";
  if (
    params.aspectRatio !== null &&
    !isBoardObjectAspectCompatible(
      params.transform.width,
      params.transform.height,
      params.aspectRatio,
    )
  ) {
    throw validationFailedError([{ field, code: "INVALID_ASPECT_RATIO" }]);
  }
  if (
    !isBoardObjectTransformWithinSheet(params.transform, {
      width: params.board.sheetWidth,
      height: params.board.sheetHeight,
    })
  ) {
    throw validationFailedError([{ field, code: "OUT_OF_BOUNDS" }]);
  }
}

async function assertActiveMemberInFamily(params: {
  tx: DbClient;
  familyId: string;
  memberId: string;
  field: string;
}): Promise<Member> {
  const member = await params.tx.member.findFirst({
    where: { id: params.memberId, familyId: params.familyId, deletedAt: null },
  });
  if (!member) {
    throw validationFailedError([{ field: params.field, code: "INVALID_MEMBER" }]);
  }
  return member;
}

async function nextTopLayer(tx: BoardObjectTransaction, boardId: string): Promise<number> {
  const aggregate = await tx.boardObject.aggregate({
    where: { boardId },
    _max: { layer: true },
  });
  const next = (aggregate._max.layer ?? -1) + 1;
  if (next > BOARD_OBJECT_LIMITS.layerSafeMax) {
    throw stateConflictError("ไม่สามารถเพิ่มลำดับชั้นของวัตถุได้");
  }
  return next;
}

function payloadJsonFromCreateInput(input: CreateBoardObjectInput): Record<string, unknown> {
  if (input.type === "image") {
    return { crop: input.payload.crop ?? null };
  }
  if (input.type === "text") {
    return {
      text: input.payload.text,
      color: input.payload.color,
      fontSize: input.payload.fontSize,
    };
  }
  if (input.type === "sticky") {
    return {
      text: input.payload.text,
      backgroundColor: input.payload.backgroundColor,
      textColor: input.payload.textColor,
      fontSize: input.payload.fontSize,
    };
  }
  if (input.type === "member_tag") {
    return {};
  }
  return { stickerAssetId: input.payload.stickerAssetId };
}

function readTextPayload(object: BoardObject): {
  text: string;
  color: string;
  fontSize: number;
} {
  const raw =
    object.payload !== null && typeof object.payload === "object" && !Array.isArray(object.payload)
      ? (object.payload as Record<string, unknown>)
      : {};
  return {
    text: typeof raw.text === "string" ? raw.text : "",
    color: typeof raw.color === "string" ? raw.color : "#000000",
    fontSize: typeof raw.fontSize === "number" ? raw.fontSize : 16,
  };
}

function readStickyPayload(object: BoardObject): {
  text: string;
  backgroundColor: string;
  textColor: string;
  fontSize: number;
} {
  const raw =
    object.payload !== null && typeof object.payload === "object" && !Array.isArray(object.payload)
      ? (object.payload as Record<string, unknown>)
      : {};
  return {
    text: typeof raw.text === "string" ? raw.text : "",
    backgroundColor: typeof raw.backgroundColor === "string" ? raw.backgroundColor : "#fff7cc",
    textColor: typeof raw.textColor === "string" ? raw.textColor : "#000000",
    fontSize: typeof raw.fontSize === "number" ? raw.fontSize : 16,
  };
}

/**
 * Creates one Board object. Any active Family member may add objects to an
 * active Board; source/type/bounds/aspect-ratio checks and MediaReference
 * insertion commit atomically with the object and audit event.
 */
export async function createBoardObject(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  input: CreateBoardObjectInput;
  requestId: string;
}): Promise<BoardObjectView> {
  const { db, actor, familyId, boardId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  const view = await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const board = await loadBoardOrThrow(tx, familyId, boardId);
    assertBoardActive(board);

    let mediaId: string | null = null;
    let memberId: string | null = null;
    let aspectRatio: number | null = null;
    if (input.type === "image") {
      const media = await assertBoardImageMediaEligible({
        db: tx,
        familyId,
        boardId,
        mediaId: input.payload.mediaId,
        field: "payload.mediaId",
      });
      mediaId = media.id;
      aspectRatio = media.aspectRatio;
    } else if (input.type === "member_tag") {
      const member = await assertActiveMemberInFamily({
        tx,
        familyId,
        memberId: input.payload.memberId,
        field: "payload.memberId",
      });
      memberId = member.id;
    } else if (input.type === "sticker") {
      aspectRatio = BOARD_STICKER_ASPECT_RATIOS[input.payload.stickerAssetId];
    }
    assertGeometryValid({
      transform: input.transform,
      board,
      aspectRatio,
    });
    const layer = input.layer ?? (await nextTopLayer(tx, boardId));
    const created = await tx.boardObject.create({
      data: {
        boardId,
        creatorUserId: access.actor.id,
        type: input.type,
        x: input.transform.x,
        y: input.transform.y,
        width: input.transform.width,
        height: input.transform.height,
        rotation: input.transform.rotation,
        layer,
        locked: false,
        payload: payloadJsonFromCreateInput(input) as Prisma.InputJsonValue,
        mediaId,
        memberId,
        revision: 1,
      },
      select: { id: true },
    });
    if (input.type === "image" && mediaId) {
      await tx.mediaReference.create({
        data: {
          mediaId,
          ownerType: "board_object_image",
          ownerId: created.id,
          slotKey: BOARD_OBJECT_IMAGE_REFERENCE_SLOT,
        },
      });
    }
    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.create,
      actorUserId: access.actor.id,
      actorRoleSummary: boardActorRoleSummary(access.membership),
      familyId,
      targetType: "board_object",
      targetId: created.id,
      outcome: "success",
      requestId,
      changeSummary: {
        type: input.type,
        layer,
        objectRevision: 1,
        hasImageReference: input.type === "image",
      },
    });
    const createdView = await loadBoardObjectViewOrThrow({
      db: tx,
      familyId,
      boardId,
      objectId: created.id,
      viewerUserId: actor.id,
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "object_created",
      payload: { object: createdView },
      failTransactionOnError: true,
    });
    return createdView;
  }, DB_TRANSACTION_OPTIONS);
  return view;
}

/**
 * Updates a Board object's transform, type-specific payload (crop/style/tag/
 * sticker), or manual lock state. Object creator, board creator, or
 * board.manage_all holder may edit. A locked object only accepts a pure
 * unlock; every successful mutation bumps the object revision.
 */
export async function updateBoardObject(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  input: UpdateBoardObjectInput;
  requestId: string;
}): Promise<BoardObjectView> {
  const { db, actor, familyId, boardId, objectId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(objectId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const {
      actor: freshActor,
      membership,
      board,
      object,
    } = await requireManagedBoardObject({
      db: tx,
      actor,
      familyId,
      boardId,
      objectId,
    });
    assertBoardActive(board);
    if (object.locked && input.locked !== false) {
      throw objectLockedError();
    }
    if (object.revision !== input.expectedObjectRevision) {
      throw revisionConflictError();
    }

    if (input.locked !== undefined) {
      const updated = await tx.boardObject.update({
        where: { id: object.id },
        data: { locked: input.locked, revision: { increment: 1 } },
        select: { revision: true },
      });
      await writeAuditEvent(tx, {
        action: BOARD_OBJECT_AUDIT_ACTIONS.update,
        actorUserId: freshActor.id,
        actorRoleSummary: boardActorRoleSummary(membership),
        familyId,
        targetType: "board_object",
        targetId: object.id,
        outcome: "success",
        requestId,
        changeSummary: {
          fields: ["locked"],
          type: object.type,
          lockedBefore: object.locked,
          lockedAfter: input.locked,
          objectRevisionBefore: object.revision,
          objectRevisionAfter: updated.revision,
        },
      });
      const lockedView = await loadBoardObjectViewOrThrow({
        db: tx,
        familyId,
        boardId,
        objectId,
        viewerUserId: actor.id,
      });
      await enqueueBoardRoomOutboxEvent({
        db: tx,
        boardId,
        eventType: "object_updated",
        payload: { object: lockedView },
        failTransactionOnError: true,
      });
      return lockedView;
    }

    const nextTransform =
      input.transform !== undefined
        ? mergeBoardObjectTransformPatch(transformFromObject(object), input.transform)
        : transformFromObject(object);
    let nextPayload: Prisma.InputJsonValue = object.payload as Prisma.InputJsonValue;
    const nextMediaId = object.mediaId;
    let nextMemberId = object.memberId;
    let aspectRatio: number | null = null;
    let payloadFieldNames: string[] = [];

    if (input.payload !== undefined) {
      const payloadSchema = boardObjectPayloadUpdateSchemaForType(object.type);
      const parsed = parseRequestInput(z.object({ payload: payloadSchema }).strict(), {
        payload: input.payload,
      }).payload as Record<string, unknown>;

      if (object.type === "image") {
        nextPayload = { crop: parsed.crop ?? null };
        payloadFieldNames = ["crop"];
      } else if (object.type === "text") {
        const current = readTextPayload(object);
        payloadFieldNames = Object.keys(parsed);
        nextPayload = {
          text: (parsed.text as string | undefined) ?? current.text,
          color: (parsed.color as string | undefined) ?? current.color,
          fontSize: (parsed.fontSize as number | undefined) ?? current.fontSize,
        };
      } else if (object.type === "sticky") {
        const current = readStickyPayload(object);
        payloadFieldNames = Object.keys(parsed);
        nextPayload = {
          text: (parsed.text as string | undefined) ?? current.text,
          backgroundColor:
            (parsed.backgroundColor as string | undefined) ?? current.backgroundColor,
          textColor: (parsed.textColor as string | undefined) ?? current.textColor,
          fontSize: (parsed.fontSize as number | undefined) ?? current.fontSize,
        };
      } else if (object.type === "member_tag") {
        const memberId = parsed.memberId as string;
        const member = await assertActiveMemberInFamily({
          tx,
          familyId,
          memberId,
          field: "payload.memberId",
        });
        nextMemberId = member.id;
        nextPayload = {};
        payloadFieldNames = ["memberId"];
      } else {
        const stickerAssetId = parsed.stickerAssetId as BoardStickerAssetId;
        nextPayload = { stickerAssetId };
        payloadFieldNames = ["stickerAssetId"];
      }
    }

    if (object.type === "image" && nextMediaId) {
      const media = await tx.media.findUnique({
        where: { id: nextMediaId },
        select: { width: true, height: true },
      });
      aspectRatio = mediaAspectRatio(media);
    } else if (object.type === "sticker") {
      const assetId = (
        nextPayload !== null && typeof nextPayload === "object" && !Array.isArray(nextPayload)
          ? (nextPayload as Record<string, unknown>).stickerAssetId
          : undefined
      ) as BoardStickerAssetId | undefined;
      aspectRatio = assetId ? (BOARD_STICKER_ASPECT_RATIOS[assetId] ?? null) : null;
    }
    assertGeometryValid({ transform: nextTransform, board, aspectRatio });

    const fields: string[] = [];
    if (input.transform !== undefined) fields.push("transform");
    if (input.payload !== undefined) fields.push("payload");
    if (input.layer !== undefined) fields.push("layer");

    const updated = await tx.boardObject.update({
      where: { id: object.id },
      data: {
        x: nextTransform.x,
        y: nextTransform.y,
        width: nextTransform.width,
        height: nextTransform.height,
        rotation: nextTransform.rotation,
        layer: input.layer ?? object.layer,
        payload: nextPayload,
        mediaId: nextMediaId,
        memberId: nextMemberId,
        revision: { increment: 1 },
      },
      select: { revision: true },
    });
    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.update,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board_object",
      targetId: object.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields,
        payloadFields: payloadFieldNames,
        type: object.type,
        objectRevisionBefore: object.revision,
        objectRevisionAfter: updated.revision,
        ...(input.layer !== undefined
          ? { layerBefore: object.layer, layerAfter: input.layer }
          : {}),
      },
    });
    const updatedView = await loadBoardObjectViewOrThrow({
      db: tx,
      familyId,
      boardId,
      objectId,
      viewerUserId: actor.id,
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "object_updated",
      payload: { object: updatedView },
      failTransactionOnError: true,
    });
    return updatedView;
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Replaces only this image object's Media reference with another eligible
 * Family-wide image. Crop resets, the new placement is centered inside the
 * old rectangle with the new image's aspect ratio, and shared Media files are
 * never deleted or modified.
 */
export async function replaceBoardObjectImage(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  input: ReplaceBoardObjectMediaInput;
  requestId: string;
}): Promise<BoardObjectView> {
  const { db, actor, familyId, boardId, objectId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(objectId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const {
      actor: freshActor,
      membership,
      board,
      object,
    } = await requireManagedBoardObject({
      db: tx,
      actor,
      familyId,
      boardId,
      objectId,
    });
    assertBoardActive(board);
    if (object.type !== "image") {
      throw validationFailedError([{ field: "mediaId", code: "INVALID_OBJECT_TYPE" }]);
    }
    if (object.locked) throw objectLockedError();
    if (object.revision !== input.expectedObjectRevision) {
      throw revisionConflictError();
    }
    const media = await assertBoardImageMediaEligible({
      db: tx,
      familyId,
      boardId,
      mediaId: input.mediaId,
      field: "mediaId",
    });
    const oldTransform = transformFromObject(object);
    const nextTransform =
      media.aspectRatio !== null
        ? fitReplacementBoardObjectTransform({
            oldTransform,
            aspectRatio: media.aspectRatio,
          })
        : oldTransform;
    assertGeometryValid({
      transform: nextTransform,
      board,
      aspectRatio: media.aspectRatio,
    });
    const updated = await tx.boardObject.update({
      where: { id: object.id },
      data: {
        mediaId: media.id,
        payload: { crop: null },
        x: nextTransform.x,
        y: nextTransform.y,
        width: nextTransform.width,
        height: nextTransform.height,
        revision: { increment: 1 },
      },
      select: { revision: true },
    });
    await tx.mediaReference.deleteMany({
      where: {
        ownerType: "board_object_image",
        ownerId: object.id,
      },
    });
    await tx.mediaReference.create({
      data: {
        mediaId: media.id,
        ownerType: "board_object_image",
        ownerId: object.id,
        slotKey: BOARD_OBJECT_IMAGE_REFERENCE_SLOT,
      },
    });
    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.replaceMedia,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board_object",
      targetId: object.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields: ["mediaId", "payload", "transform"],
        cropReset: true,
        objectRevisionBefore: object.revision,
        objectRevisionAfter: updated.revision,
      },
    });
    const replacedView = await loadBoardObjectViewOrThrow({
      db: tx,
      familyId,
      boardId,
      objectId,
      viewerUserId: actor.id,
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "object_updated",
      payload: { object: replacedView },
      failTransactionOnError: true,
    });
    return replacedView;
  }, DB_TRANSACTION_OPTIONS);
}
