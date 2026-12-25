import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { getJsonEnvelope } from "@/lib/api/get-json-envelope";

type FamilyTreeRevisionData = {
  treeRevision: number;
};

/**
 * Reads the latest Family tree revision after a relationship conflict. The
 * tree read endpoint returns treeRevision even when no root is configured.
 */
export function requestFamilyTreeRevision(
  familyId: string,
): Promise<ApiEnvelope<FamilyTreeRevisionData>> {
  return getJsonEnvelope<FamilyTreeRevisionData>(
    `/api/families/${encodeURIComponent(familyId)}/tree`,
  );
}
