import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import { getAdminStorageOverview } from "@/server/quotas/storage-administration";
import type { AdminStorageOverview } from "../types";

export type AdminStoragePageData =
  { canAccess: false } | { canAccess: true; actorId: string; overview: AdminStorageOverview };

/** Loads SA-only storage overview metadata; non-SA receives a no-access state. */
export async function loadAdminStoragePageData(params: {
  actor: User;
}): Promise<AdminStoragePageData> {
  if (!isPlatformSuperAdmin(params.actor)) return { canAccess: false };
  try {
    const overview = await getAdminStorageOverview({ db: getPrisma(), actor: params.actor });
    return { canAccess: true, actorId: params.actor.id, overview };
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return { canAccess: false };
    throw error;
  }
}
