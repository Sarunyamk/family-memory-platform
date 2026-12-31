import { Badge } from "@/components/ui/badge";
import { QUOTA_CONTENT, QUOTA_FEATURE_LABELS } from "../constants/quotas-content";
import type { QuotaFeatureView } from "../types";

export function QuotaFeatureList({ quotas }: { quotas: readonly QuotaFeatureView[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-3">
      {quotas.map((quota) => (
        <li
          key={quota.feature}
          className="flex flex-col gap-2 rounded-lg border border-border bg-background/40 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-label font-semibold text-foreground">
              {QUOTA_FEATURE_LABELS[quota.feature]}
            </h3>
            <Badge tone={quota.remaining === 0 ? "warning" : "primary"}>
              {quota.remaining === 0
                ? QUOTA_CONTENT.fullBadge
                : `${QUOTA_CONTENT.availableBadgePrefix}${quota.remaining}${QUOTA_CONTENT.availableBadgeSuffix}`}
            </Badge>
          </div>
          <p className="text-meta text-ink-2">
            {`${QUOTA_CONTENT.usedLabel} ${quota.used} / ${quota.ceiling} ${QUOTA_CONTENT.itemUnit}`}
          </p>
          <p className="text-meta text-muted">
            {`${QUOTA_CONTENT.remainingLabel} ${quota.remaining} ${QUOTA_CONTENT.itemUnit}`}
          </p>
        </li>
      ))}
    </ul>
  );
}
