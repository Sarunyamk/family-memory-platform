import type { MediaPurpose, PrismaClient, User } from "@/generated/prisma/client";
import type { MemoryDraftMediaUploadInput } from "@/domain/schemas/memory";
import { isUuid } from "@/lib/validation/is-uuid";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  stateConflictError,
} from "@/server/http/api-errors";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import type { MediaObjectStorage } from "@/server/media/media-object-storage";
import {
  initiateMediaUpload,
  type MediaUploadAuthorizationView,
} from "@/server/media/media-uploads";
import { resolveMemoryAccess } from "./memory-access";

const MEMORY_DRAFT_PURPOSES: ReadonlySet<MemoryPurpose> = new Set([
  "memory_cover",
  "memory_scene_image",
  "memory_scene_video",
]);
type MemoryPurpose = "memory_cover" | "memory_scene_image" | "memory_scene_video";

async function requireMemoryEditContext(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  memoryId: string;
}) {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const memory = await db.memory.findFirst({ where: { id: memoryId, familyId } });
  if (!memory) throw notFoundOrNoAccessError();
  const permission = await resolveMemoryAccess({
    db,
    membership: access.membership,
    memory,
    actorUserId: access.actor.id,
  });
  if (memory.status === "archived") throw stateConflictError("ความทรงจำที่เก็บเข้าคลังอ่านได้อย่างเดียว");
  if (!permission.canEditDraft) {
    if (memory.status === "draft") throw notFoundOrNoAccessError();
    throw forbiddenError();
  }
  return { access, memory };
}

export async function authorizeMemoryDraftMediaUploadContext(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  contextType: "board" | "memory_draft" | "member" | "capsule";
  contextId: string;
  purpose: MediaPurpose;
}): Promise<void> {
  if (params.contextType !== "memory_draft") return;
  if (!MEMORY_DRAFT_PURPOSES.has(params.purpose as MemoryPurpose)) {
    throw forbiddenError();
  }
  await requireMemoryEditContext({
    db: params.db,
    actor: params.actor,
    familyId: params.familyId,
    memoryId: params.contextId,
  });
}

export async function assertMemoryDraftMediaUploadReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  await requireMemoryEditContext(params);
}

export async function initiateMemoryDraftMediaUpload(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  memoryId: string;
  input: MemoryDraftMediaUploadInput;
  requestId: string;
}): Promise<MediaUploadAuthorizationView> {
  const { db, storage, actor, familyId, memoryId, input, requestId } = params;
  await requireMemoryEditContext({ db, actor, familyId, memoryId });
  return initiateMediaUpload({
    db,
    storage,
    actor,
    familyId,
    input: {
      contextType: "memory_draft",
      contextId: memoryId,
      purpose: input.purpose,
      ...(input.declaredByteSize === undefined ? {} : { declaredByteSize: input.declaredByteSize }),
      ...(input.declaredMimeType === undefined ? {} : { declaredMimeType: input.declaredMimeType }),
      ...(input.consentAttestation === undefined
        ? {}
        : { consentAttestation: input.consentAttestation }),
      ...(input.aiGenerated === undefined ? {} : { aiGenerated: input.aiGenerated }),
      ...(input.sourceMetadata === undefined ? {} : { sourceMetadata: input.sourceMetadata }),
    },
    requestId,
    authorizeContext: authorizeMemoryDraftMediaUploadContext,
  });
}
