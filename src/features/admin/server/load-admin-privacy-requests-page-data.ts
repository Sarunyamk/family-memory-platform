import type { User } from "@/generated/prisma/client";
import { PRIVACY_REQUEST_LIST_DEFAULT_LIMIT } from "@/domain/constants/privacy";
import { getPrisma } from "@/server/db/prisma";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import { listAdminPrivacyRequests } from "@/server/privacy/privacy-request-admin";
import type { AdminPrivacyRequestPageInfo, AdminPrivacyRequestView } from "../types";

export type AdminPrivacyRequestsPageData =
  | { canAccess: false }
  | {
      canAccess: true;
      actorId: string;
      requests: AdminPrivacyRequestView[];
      pageInfo: AdminPrivacyRequestPageInfo;
    };

/** Loads the first page of privacy requests for platform Super Admins only. */
export async function loadAdminPrivacyRequestsPageData(params: {
  actor: User;
}): Promise<AdminPrivacyRequestsPageData> {
  if (!isPlatformSuperAdmin(params.actor)) return { canAccess: false };
  try {
    const data = await listAdminPrivacyRequests({
      db: getPrisma(),
      actor: params.actor,
      query: { limit: PRIVACY_REQUEST_LIST_DEFAULT_LIMIT },
    });
    return {
      canAccess: true,
      actorId: params.actor.id,
      requests: data.requests,
      pageInfo: data.pageInfo,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return { canAccess: false };
    throw error;
  }
}
