import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { TREE_PDF_CONTENT } from "../constants/tree-pdf-content";

export function resolveTreePdfErrorMessage(error: ApiErrorPayload): string {
  if (error.code === "REAUTH_REQUIRED") return TREE_PDF_CONTENT.exportPanelReauthMessage;
  if (error.code === "ACTION_FORBIDDEN" || error.code === "NOT_FOUND_OR_NO_ACCESS") {
    return TREE_PDF_CONTENT.exportPanelForbiddenMessage;
  }
  if (error.code === "EXPORT_ALREADY_ACTIVE") {
    return TREE_PDF_CONTENT.exportPanelAlreadyActiveMessage;
  }
  if (error.code === "RATE_LIMITED") return TREE_PDF_CONTENT.exportPanelRateLimitedMessage;
  return formatApiErrorNotice(error);
}
