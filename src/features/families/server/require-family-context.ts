import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { getFamilyContext, type FamilyContext } from "@/server/families/families";
import { ApiError } from "@/server/http/api-error";

/**
 * Loads the Family context for a page, mapping authorization/missing-family
 * ApiErrors to the framework's generic 404 (no existence disclosure).
 */
export async function requireFamilyContextForPage(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyContext> {
  try {
    return await getFamilyContext({
      actor: params.actor,
      familyId: params.familyId,
      db: getPrisma(),
    });
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
