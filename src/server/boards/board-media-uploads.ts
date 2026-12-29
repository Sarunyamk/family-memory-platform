import type { MediaPurpose, PrismaClient, User } from "@/generated/prisma/client";
import type { BoardMediaUploadInput } from "@/domain/schemas/board-object";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import type { MediaUploadAuthorizationView } from "@/server/media/media-uploads";
import { initiateMediaUpload } from "@/server/media/media-uploads";
import { forbiddenError, notFoundOrNoAccessError } from "@/server/http/api-errors";
import { assertBoardActive, loadBoardOrThrow } from "./board-access";

/**
 * RF-01 Board upload context: any active Family member may upload new images
 * for objects while the Board is active. Archived boards are read-only and
 * anything other than board_object_image is rejected.
 */
export async function authorizeBoardMediaUploadContext(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  contextType: "board" | "memory_draft" | "member" | "capsule";
  contextId: string;
  purpose: MediaPurpose;
}): Promise<void> {
  if (params.contextType !== "board") return;
  if (params.purpose !== "board_object_image") throw forbiddenError();
  await requireActiveFamilyMembership(params.db, params.actor, params.familyId);
  const board = await loadBoardOrThrow(params.db, params.familyId, params.contextId);
  assertBoardActive(board);
}

export async function assertBoardMediaUploadReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<void> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  await requireActiveFamilyMembership(db, actor, familyId);
  const board = await loadBoardOrThrow(db, familyId, boardId);
  assertBoardActive(board);
}

export async function initiateBoardMediaUpload(params: {
  db: PrismaClient;
  storage: import("@/server/media/media-object-storage").MediaObjectStorage;
  actor: User;
  familyId: string;
  boardId: string;
  input: BoardMediaUploadInput;
  requestId: string;
}): Promise<MediaUploadAuthorizationView> {
  if (!isUuid(params.familyId) || !isUuid(params.boardId)) throw notFoundOrNoAccessError();
  return initiateMediaUpload({
    db: params.db,
    storage: params.storage,
    actor: params.actor,
    familyId: params.familyId,
    input: {
      contextType: "board",
      contextId: params.boardId,
      purpose: params.input.purpose,
      ...(params.input.declaredByteSize === undefined
        ? {}
        : { declaredByteSize: params.input.declaredByteSize }),
      ...(params.input.declaredMimeType === undefined
        ? {}
        : { declaredMimeType: params.input.declaredMimeType }),
      ...(params.input.consentAttestation === undefined
        ? {}
        : { consentAttestation: params.input.consentAttestation }),
      ...(params.input.aiGenerated === undefined ? {} : { aiGenerated: params.input.aiGenerated }),
      ...(params.input.sourceMetadata === undefined
        ? {}
        : { sourceMetadata: params.input.sourceMetadata }),
    },
    requestId: params.requestId,
    authorizeContext: authorizeBoardMediaUploadContext,
  });
}
