import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { evaluateMemberCapabilitiesInFamily } from "@/server/families/evaluate-member-capabilities";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { getFamilyQuotas, listQuotaRequests } from "@/server/quotas/quotas";
import { getStoragePoolView } from "@/server/quotas/storage-accounting";
import { listStorageRequests } from "@/server/quotas/storage-requests";
import { QUOTA_REQUEST_PAGE_SIZE, STORAGE_REQUEST_PAGE_SIZE } from "../constants/quotas-content";
import type {
  FamilyQuotasView,
  QuotaMemberOption,
  QuotaRequestListData,
  QuotaRequestPageInfo,
  StoragePoolView,
  StorageRequestListData,
} from "../types";

export type FamilyQuotasPageData = {
  isSuperAdmin: boolean;
  canRequestStorage: boolean;
  canManage: boolean;
  ownQuotas: FamilyQuotasView | null;
  ownRequests: QuotaRequestListData;
  managerRequests: QuotaRequestListData;
  storage: StoragePoolView;
  storageRequests: StorageRequestListData;
  members: QuotaMemberOption[];
};

const EMPTY_REQUEST_PAGE: QuotaRequestListData = {
  requests: [],
  pageInfo: { nextCursor: null, hasMore: false },
};

function emptyRequestPage(): QuotaRequestListData {
  return {
    requests: [],
    pageInfo: { ...EMPTY_REQUEST_PAGE.pageInfo } satisfies QuotaRequestPageInfo,
  };
}

function emptyStorageRequestPage(): StorageRequestListData {
  return {
    requests: [],
    pageInfo: { ...EMPTY_REQUEST_PAGE.pageInfo },
  };
}

/** Loads own quotas/requests plus manager scope data using existing quota services. */
export async function loadFamilyQuotasPageData(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyQuotasPageData> {
  const { actor, familyId } = params;
  const db = getPrisma();
  const superAdmin = isPlatformSuperAdmin(actor);
  const membership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: actor.id } },
    select: { id: true, roles: true },
  });
  const capabilities = superAdmin
    ? null
    : (
        await evaluateMemberCapabilitiesInFamily({
          db,
          familyId,
          userId: actor.id,
        })
      ).capabilities;
  const canManage = superAdmin || Boolean(capabilities?.["quota.manage"]);
  const canRequestStorage = !superAdmin && Boolean(membership?.roles.includes("family_owner"));

  const [ownQuotas, ownRequests, managerRequests, membershipRows, storage, storageRequests] =
    await Promise.all([
      membership
        ? getFamilyQuotas({ db, actor, familyId, query: {} })
        : Promise.resolve<FamilyQuotasView | null>(null),
      membership
        ? listQuotaRequests({
            db,
            actor,
            familyId,
            query: { userId: actor.id, limit: QUOTA_REQUEST_PAGE_SIZE },
          })
        : Promise.resolve(emptyRequestPage()),
      canManage
        ? listQuotaRequests({
            db,
            actor,
            familyId,
            query: { limit: QUOTA_REQUEST_PAGE_SIZE },
          })
        : Promise.resolve(emptyRequestPage()),
      canManage
        ? db.membership.findMany({
            where: { familyId, user: { status: "active" } },
            select: {
              userId: true,
              roles: true,
              user: { select: { username: true } },
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          })
        : Promise.resolve([]),
      getStoragePoolView(db, familyId),
      canRequestStorage
        ? listStorageRequests({
            db,
            actor,
            familyId,
            query: { limit: STORAGE_REQUEST_PAGE_SIZE },
          })
        : Promise.resolve(emptyStorageRequestPage()),
    ]);

  const members: QuotaMemberOption[] = membershipRows
    .map((row) => ({
      userId: row.userId,
      username: row.user.username ?? row.userId,
      roles: row.roles as string[],
    }))
    .sort((first, second) => first.username.localeCompare(second.username, "th"));

  return {
    isSuperAdmin: superAdmin,
    canRequestStorage,
    canManage,
    ownQuotas,
    ownRequests,
    managerRequests,
    storage,
    storageRequests,
    members,
  };
}
