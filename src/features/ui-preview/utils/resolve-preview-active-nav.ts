import { isMainNavId, type MainNavId } from "@/lib/constants/navigation";
import {
  PREVIEW_DEFAULT_NAV,
  PREVIEW_VIEW_PARAM,
} from "@/features/ui-preview/constants/preview-content";
import type { PreviewSearchParams } from "@/features/ui-preview/types";

export function resolvePreviewActiveNav(params: PreviewSearchParams): MainNavId {
  const rawValue = params[PREVIEW_VIEW_PARAM];
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  return isMainNavId(value) ? value : PREVIEW_DEFAULT_NAV;
}
