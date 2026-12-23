import { randomUUID } from "node:crypto";
import type { PrismaClient, User } from "@/generated/prisma/client";
import type { CreatePendingUserInput } from "@/domain/schemas/account";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { getPrisma } from "@/server/db/prisma";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { usernameTakenError } from "@/server/http/api-errors";
import { assertSuperAdmin } from "./authorization";

export type CreatedPendingUser = {
  userId: string;
  username: string;
  status: "active";
  accountRevision: number;
};

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Super Admin provisioning of a pending local account. The account has no
 * credential Account row yet, so it cannot sign in until invite redemption
 * activates it; no email/LINE identity is collected.
 */
export async function createPendingUser(params: {
  actor: User;
  input: CreatePendingUserInput;
  requestId: string;
  db?: PrismaClient;
}): Promise<CreatedPendingUser> {
  const { actor, input, requestId } = params;
  const db = params.db ?? getPrisma();

  assertSuperAdmin(actor);

  const existing = await db.user.findUnique({
    where: { username: input.username },
    select: { id: true },
  });
  if (existing) throw usernameTakenError();

  const userId = randomUUID();
  try {
    await db.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          name: input.username,
          email: `${userId}@local.invalid`,
          emailVerified: false,
          username: input.username,
          displayUsername: input.username,
          status: "active",
          accountRevision: 1,
        },
      });

      await writeAuditEvent(tx, {
        action: "user_create",
        actorUserId: actor.id,
        actorRoleSummary: "platform_super_admin",
        targetType: "user",
        targetId: userId,
        outcome: "success",
        requestId,
        changeSummary: {
          username: input.username,
          status: "active",
          accountRevision: 1,
        },
      });
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (isUniqueConstraintError(error)) throw usernameTakenError();
    throw error;
  }

  return {
    userId,
    username: input.username,
    status: "active",
    accountRevision: 1,
  };
}
