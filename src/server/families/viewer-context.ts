import type { PrismaClient, User } from "@/generated/prisma/client";
import { CAPABILITIES, type CapabilityName } from "@/domain/constants/capabilities";
import { isPlatformSuperAdmin } from "./family-access";
import {
  enabledCapabilityNames,
  evaluateMemberCapabilitiesInFamily,
} from "./evaluate-member-capabilities";

export type ViewerFamilyContext = {
  id: string;
  name: string;
  timezone: string;
  roles: string[];
  capabilities: CapabilityName[];
};

export type ViewerContext = {
  user: {
    id: string;
    username: string | null;
    platformRole: string | null;
  };
  families: ViewerFamilyContext[];
};

/**
 * Frozen `GET /api/me` projection: active account + current Family memberships
 * only. No email, credentials, or other accounts' data are returned.
 */
export async function getViewerContext(params: {
  db: PrismaClient;
  actor: User;
}): Promise<ViewerContext> {
  const { db, actor } = params;
  const memberships = await db.membership.findMany({
    where: { userId: actor.id },
    select: {
      roles: true,
      family: { select: { id: true, name: true, timezone: true } },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const superAdmin = isPlatformSuperAdmin(actor);
  const families = await Promise.all(
    memberships.map(async (membership) => {
      const capabilities = superAdmin
        ? [...CAPABILITIES]
        : enabledCapabilityNames(
            (
              await evaluateMemberCapabilitiesInFamily({
                db,
                familyId: membership.family.id,
                userId: actor.id,
              })
            ).capabilities,
          );
      return {
        id: membership.family.id,
        name: membership.family.name,
        timezone: membership.family.timezone,
        roles: membership.roles as string[],
        capabilities,
      };
    }),
  );

  return {
    user: {
      id: actor.id,
      username: actor.username,
      platformRole: actor.platformRole,
    },
    families,
  };
}
