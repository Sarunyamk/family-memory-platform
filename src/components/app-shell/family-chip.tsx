export type FamilyChipProps = {
  familyName: string;
  familyRoleLabel?: string;
};

export function FamilyChip({ familyName, familyRoleLabel }: FamilyChipProps) {
  return (
    <span className="inline-flex min-h-8 max-w-48 items-center gap-2 rounded-pill border border-border bg-surface px-3 py-1 text-meta font-medium text-foreground">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-gold" />
      <span className="truncate">{familyName}</span>
      {familyRoleLabel ? (
        <span className="hidden truncate text-muted sm:inline">· {familyRoleLabel}</span>
      ) : null}
    </span>
  );
}
