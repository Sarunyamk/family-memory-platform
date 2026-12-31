/** Formats exact byte counts with thousands separators; storage units remain bytes. */
export function formatQuotaBytes(bytes: number): string {
  const normalized = Number.isFinite(bytes) ? Math.max(0, Math.trunc(bytes)) : 0;
  const grouped = normalized.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${grouped} ไบต์`;
}
