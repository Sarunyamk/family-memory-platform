import { EXPORT_ACTIVE_STATUSES, type ExportStatus } from "@/domain/constants/exports";

export function isExportActive(status: ExportStatus): boolean {
  return (EXPORT_ACTIVE_STATUSES as readonly string[]).includes(status);
}
