import type { PrismaClient, User } from "@/generated/prisma/client";
import { CAPABILITIES, type CapabilityName } from "@/domain/constants/capabilities";
import type { CreateFamilyInput, UpdateFamilyInput } from "@/domain/schemas/family";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  familyCreationNotAllowedError,
  forbiddenError,
  notFoundOrNoAccessError,
  revisionConflictError,
} from "@/server/http/api-errors";
import { isUuid } from "@/lib/validation/is-uuid";
import {
  isPlatformSuperAdmin,
  requireFamilyManager,
  requireFamilyMemberOrSuperAdmin,
  type DbClient,
} from "./family-access";
import {
  enabledCapabilityNames,
  evaluateMemberCapabilitiesInFamily,
} from "./evaluate-member-capabilities";

export type FamilyContext = {
  familyId: string;
  name: string;
  timezone: string;
  roles: string[];
  platformRole: string | null;
  effectiveCapabilities: CapabilityName[];
  settingsRevision: number;
  authorizationRevision: number;
};

export type CreatedFamily = {
  familyId: string;
  name: string;
  timezone: string;
  roles: ["family_owner"];
  settingsRevision: number;
  authorizationRevision: number;
};

export async function createFamily(params: {
  actor: User;
  input: CreateFamilyInput;
  requestId: string;
  db: PrismaClient;
}): Promise<CreatedFamily> {
  const { actor, input, requestId, db } = params;
  if (actor.status !== "active") throw forbiddenError();
  const timezone = input.timezone ?? "Asia/Bangkok";
  const now = new Date();

  const created = await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `user-family-create:${actor.id}`);

    const membershipCount = await tx.membership.count({ where: { userId: actor.id } });
    let consumedGrant: {
      id: string;
      familyId: string | null;
      issuedByUserId: string;
    } | null = null;

    if (membershipCount > 0) {
      const grant = await tx.creationGrant.findFirst({
        where: { issuedToUserId: actor.id, status: "active" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, familyId: true, issuedByUserId: true },
      });
      if (!grant) throw familyCreationNotAllowedError();

      const consumed = await tx.creationGrant.updateMany({
        where: { id: grant.id, status: "active", issuedToUserId: actor.id },
        data: { status: "consumed", consumedAt: now },
      });
      if (consumed.count !== 1) throw familyCreationNotAllowedError();
      consumedGrant = grant;
    }

    const family = await tx.family.create({
      data: {
        name: input.name,
        timezone,
        settingsRevision: 1,
        authorizationRevision: 1,
        treeRevision: 1,
      },
    });

    await tx.membership.create({
      data: {
        familyId: family.id,
        userId: actor.id,
        roles: ["family_owner"],
      },
    });

    if (consumedGrant?.familyId) {
      await tx.family.update({
        where: { id: consumedGrant.familyId },
        data: { authorizationRevision: { increment: 1 } },
      });
    }

    await writeAuditEvent(tx, {
      action: "family_create",
      actorUserId: actor.id,
      actorRoleSummary: actor.platformRole ?? "user",
      familyId: family.id,
      targetType: "family",
      targetId: family.id,
      outcome: "success",
      requestId,
      changeSummary: {
        name: family.name,
        timezone: family.timezone,
        settingsRevision: family.settingsRevision,
        authorizationRevision: family.authorizationRevision,
        grantId: consumedGrant?.id ?? null,
      },
    });

    if (consumedGrant) {
      await writeAuditEvent(tx, {
        action: "creation_grant_use",
        actorUserId: actor.id,
        actorRoleSummary: actor.platformRole ?? "user",
        familyId: family.id,
        targetType: "creation_grant",
        targetId: consumedGrant.id,
        outcome: "success",
        requestId,
        changeSummary: {
          grantId: consumedGrant.id,
          issuedByUserId: consumedGrant.issuedByUserId,
          sourceFamilyId: consumedGrant.familyId,
          usedByFamilyId: family.id,
        },
      });
    }

    return family;
  }, DB_TRANSACTION_OPTIONS);

  return {
    familyId: created.id,
    name: created.name,
    timezone: created.timezone,
    roles: ["family_owner"],
    settingsRevision: created.settingsRevision,
    authorizationRevision: created.authorizationRevision,
  };
}

export async function getFamilyContext(params: {
  actor: User;
  familyId: string;
  db: DbClient;
}): Promise<FamilyContext> {
  const { actor, familyId, db } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const { family, membership, isSuperAdmin } = await requireFamilyMemberOrSuperAdmin(
    db,
    actor,
    familyId,
  );

  const capabilities = isSuperAdmin
    ? (Object.fromEntries(CAPABILITIES.map((capability) => [capability, true])) as Record<
        CapabilityName,
        boolean
      >)
    : (
        await evaluateMemberCapabilitiesInFamily({
          db,
          familyId,
          userId: actor.id,
        })
      ).capabilities;

  return {
    familyId: family.id,
    name: family.name,
    timezone: family.timezone,
    roles: membership?.roles ?? [],
    platformRole: actor.platformRole,
    effectiveCapabilities:
      isSuperAdmin && !membership ? [...CAPABILITIES] : enabledCapabilityNames(capabilities),
    settingsRevision: family.settingsRevision,
    authorizationRevision: family.authorizationRevision,
  };
}

export async function updateFamily(params: {
  actor: User;
  familyId: string;
  input: UpdateFamilyInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{
  familyId: string;
  name: string;
  timezone: string;
  settingsRevision: number;
  authorizationRevision: number;
}> {
  const { actor, familyId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `family-settings:${familyId}`);
    const { family } = await requireFamilyManager(tx, actor, familyId);
    if (family.settingsRevision !== input.expectedRevision) throw revisionConflictError();

    const updated = await tx.family.update({
      where: { id: family.id },
      data: {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.timezone === undefined ? {} : { timezone: input.timezone }),
        settingsRevision: { increment: 1 },
      },
    });

    await writeAuditEvent(tx, {
      action: "family_settings_change",
      actorUserId: actor.id,
      actorRoleSummary: isPlatformSuperAdmin(actor) ? "platform_super_admin" : "family_owner",
      familyId: family.id,
      targetType: "family",
      targetId: family.id,
      outcome: "success",
      requestId,
      changeSummary: {
        nameBefore: family.name,
        nameAfter: updated.name,
        timezoneBefore: family.timezone,
        timezoneAfter: updated.timezone,
        settingsRevisionBefore: family.settingsRevision,
        settingsRevisionAfter: updated.settingsRevision,
      },
    });

    return {
      familyId: updated.id,
      name: updated.name,
      timezone: updated.timezone,
      settingsRevision: updated.settingsRevision,
      authorizationRevision: updated.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}
