import type { ReactNode } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  illustration?: ReactNode;
  className?: string;
};

export function EmptyState({
  title,
  description,
  action,
  illustration,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={joinClassNames(
        "flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-background/60 px-5 py-6 text-center",
        className,
      )}
    >
      {illustration ? <div className="mb-1">{illustration}</div> : null}
      <p className="font-serif text-h3 font-semibold text-foreground">{title}</p>
      {description ? <p className="max-w-md text-body text-muted">{description}</p> : null}
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}
