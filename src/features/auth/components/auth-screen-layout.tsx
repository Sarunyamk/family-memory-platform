import type { ReactNode } from "react";

export type AuthScreenLayoutProps = {
  title: string;
  description?: string;
  topAction?: ReactNode;
  children: ReactNode;
};

export function AuthScreenLayout({
  title,
  description,
  topAction,
  children,
}: AuthScreenLayoutProps) {
  return (
    <main className="min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-serif text-h3 font-semibold text-primary">
            <span
              aria-hidden="true"
              className="grid size-9 place-items-center rounded-md bg-primary font-serif text-label font-semibold text-primary-foreground"
            >
              OR
            </span>
            Our Roots
          </p>
          {topAction}
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
            {title}
          </h1>
          {description ? <p className="text-body-large text-ink-2">{description}</p> : null}
        </div>
        {children}
      </div>
    </main>
  );
}
