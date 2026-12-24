import type { FamilyContext } from "@/server/families/families";
import type { ViewerFamilyContext } from "@/server/families/viewer-context";
import { loadViewerPageContext, type ViewerPageContext } from "./load-viewer-page";
import { requireFamilyContextForPage } from "./require-family-context";

export type FamilyPageContext = ViewerPageContext & {
  family: FamilyContext;
  shellFamily: ViewerFamilyContext;
};

export async function loadFamilyPageContext(params: {
  familyId: string;
  nextPath: string;
}): Promise<FamilyPageContext> {
  const base = await loadViewerPageContext(params.nextPath);
  const family = await requireFamilyContextForPage({
    actor: base.session.user,
    familyId: params.familyId,
  });
  const fromViewer = base.viewer.families.find((item) => item.id === family.familyId);
  const shellFamily: ViewerFamilyContext = fromViewer ?? {
    id: family.familyId,
    name: family.name,
    timezone: family.timezone,
    roles: family.roles,
    capabilities: family.effectiveCapabilities,
  };
  return { ...base, family, shellFamily };
}
