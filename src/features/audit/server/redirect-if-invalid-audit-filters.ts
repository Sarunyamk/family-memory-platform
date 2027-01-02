import { redirect } from "next/navigation";

export function redirectIfInvalidAuditFilters(invalid: boolean, pathname: string): void {
  if (invalid) redirect(pathname);
}
