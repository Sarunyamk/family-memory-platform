import { Prisma, type IdempotencyRecord, type PrismaClient } from "@/generated/prisma/client";
import { IDEMPOTENCY_POLICY } from "@/domain/constants/idempotency";
import { isUuid } from "@/lib/validation/is-uuid";
import { ApiError } from "@/server/http/api-error";
import { idempotencyInProgressError, idempotencyKeyReusedError } from "@/server/http/api-errors";
import { computeIdempotencyRequestHash, hashIdempotencyKey } from "./idempotency-hash";
import { readIdempotencyKey, type IdempotencyClass } from "./idempotency-key";

export type MutationExecutionResult = {
  data?: unknown;
  status?: number;
  resourceId?: string;
  revision?: number;
};

export type IdempotentMutationOutcome = {
  data?: unknown;
  status: number;
  replayed: boolean;
  resourceId?: string;
  revision?: number;
};

export type ExecuteIdempotentMutationParams = {
  db: PrismaClient;
  request: Request;
  actorId: string;
  action: string;
  idempotencyClass: IdempotencyClass;
  required: boolean;
  payload: unknown;
  targetContext?: string;
  /** Board scope for commandId lookup (`GET .../commands/{commandId}`). */
  commandBoardId?: string;
  authorizeReplay?: (record: IdempotencyRecord) => Promise<void>;
  serializeResult?: (data: unknown) => unknown;
  execute: () => Promise<MutationExecutionResult>;
};

function isP2002(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function acquireRecord(params: {
  db: PrismaClient;
  actorScope: string;
  boardId?: string;
  action: string;
  keyHash: string;
  requestHash: string;
  now: Date;
  leaseUntil: Date;
  expiresAt: Date;
}): Promise<{ record: IdempotencyRecord; owned: boolean }> {
  const { db, actorScope, boardId, action, keyHash, requestHash, now, leaseUntil, expiresAt } =
    params;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    let existing = await db.idempotencyRecord.findUnique({
      where: { actorScope_action_keyHash: { actorScope, action, keyHash } },
    });

    if (!existing && boardId) {
      const boardCommand = await db.idempotencyRecord.findUnique({
        where: { actorScope_boardId_keyHash: { actorScope, boardId, keyHash } },
      });
      if (boardCommand) {
        if (boardCommand.action !== action || boardCommand.requestHash !== requestHash) {
          throw idempotencyKeyReusedError();
        }
        existing = boardCommand;
      }
    }

    if (!existing) {
      try {
        const created = await db.idempotencyRecord.create({
          data: {
            keyHash,
            actorScope,
            boardId: boardId ?? null,
            action,
            requestHash,
            state: "processing",
            leaseUntil,
            expiresAt,
          },
        });
        return { record: created, owned: true };
      } catch (error) {
        if (isP2002(error)) continue;
        throw error;
      }
    }

    if (existing.expiresAt.getTime() <= now.getTime()) {
      await db.idempotencyRecord.deleteMany({
        where: { id: existing.id, expiresAt: { lte: now } },
      });
      continue;
    }

    if (existing.requestHash !== requestHash) throw idempotencyKeyReusedError();
    if (existing.state === "completed") return { record: existing, owned: false };

    if (existing.leaseUntil && existing.leaseUntil.getTime() > now.getTime()) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.leaseUntil.getTime() - now.getTime()) / 1000),
      );
      throw idempotencyInProgressError(retryAfterSeconds);
    }

    const takeover = await db.idempotencyRecord.updateMany({
      where: {
        id: existing.id,
        state: "processing",
        OR: [{ leaseUntil: null }, { leaseUntil: { lte: now } }],
      },
      data: { leaseUntil },
    });
    if (takeover.count === 1) return { record: { ...existing, leaseUntil }, owned: true };
    throw idempotencyInProgressError(1);
  }

  throw idempotencyInProgressError(1);
}

/**
 * Executes a mutation with optional/required Idempotency-Key semantics.
 * Only hashes of key/request and bounded result data are stored; raw request
 * bodies and secrets must never be passed into serializeResult. Validation
 * errors release the key; unknown failures leave the lease to expire so a
 * retry cannot duplicate side effects blindly.
 */
export async function executeIdempotentMutation(
  params: ExecuteIdempotentMutationParams,
): Promise<IdempotentMutationOutcome> {
  const rawKey = readIdempotencyKey(params.request, params.required);
  if (!rawKey) {
    const result = await params.execute();
    return {
      data: result.data,
      status: result.status ?? 200,
      replayed: false,
      resourceId: result.resourceId,
      revision: result.revision,
    };
  }

  const now = new Date();
  const leaseUntil = new Date(now.getTime() + IDEMPOTENCY_POLICY.leaseSeconds * 1000);
  const expiresAt = new Date(now.getTime() + IDEMPOTENCY_POLICY.ttlMs[params.idempotencyClass]);
  const actorScope = `user:${params.actorId}`;
  const keyHash = hashIdempotencyKey(rawKey);
  const requestHash = computeIdempotencyRequestHash({
    action: params.action,
    targetContext: params.targetContext,
    payload: params.payload,
  });

  const commandBoardId =
    params.commandBoardId && isUuid(params.commandBoardId) ? params.commandBoardId : undefined;
  const { record, owned } = await acquireRecord({
    db: params.db,
    actorScope,
    boardId: commandBoardId,
    action: params.action,
    keyHash,
    requestHash,
    now,
    leaseUntil,
    expiresAt,
  });

  if (!owned) {
    if (params.authorizeReplay) await params.authorizeReplay(record);
    const status = record.resultStatus ?? 200;
    const data =
      status === 204 ? undefined : record.resultJson === null ? undefined : record.resultJson;
    return {
      data,
      status,
      replayed: true,
      resourceId: record.resultResourceId ?? undefined,
      revision: record.resultRevision ?? undefined,
    };
  }

  let result: MutationExecutionResult;
  try {
    result = await params.execute();
  } catch (error) {
    if (error instanceof ApiError) {
      await params.db.idempotencyRecord
        .deleteMany({ where: { id: record.id, state: "processing" } })
        .catch(() => undefined);
    }
    throw error;
  }

  const status = result.status ?? 200;
  const serialized = params.serializeResult ? params.serializeResult(result.data) : result.data;

  await params.db.idempotencyRecord.update({
    where: { id: record.id },
    data: {
      state: "completed",
      leaseUntil: null,
      resultStatus: status,
      resultJson:
        serialized === undefined ? Prisma.JsonNull : (serialized as Prisma.InputJsonValue),
      resultResourceId: result.resourceId ?? null,
      resultRevision: result.revision ?? null,
    },
  });

  return {
    data: result.data,
    status,
    replayed: false,
    resourceId: result.resourceId,
    revision: result.revision,
  };
}

export async function cleanupExpiredIdempotencyRecords(
  db: PrismaClient,
  now: Date = new Date(),
): Promise<number> {
  const result = await db.idempotencyRecord.deleteMany({
    where: { expiresAt: { lte: now } },
  });
  return result.count;
}
