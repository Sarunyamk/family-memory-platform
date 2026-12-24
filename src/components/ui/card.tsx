import type { ReactNode } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";

type CardProps = {
  className?: string;
  children: ReactNode;
};

export function Card({ className, children }: CardProps) {
  return (
    <div
      className={joinClassNames(
        "rounded-lg border border-border bg-surface text-foreground shadow-soft",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: CardProps) {
  return (
    <div className={joinClassNames("flex flex-col gap-1 p-5 pb-0", className)}>{children}</div>
  );
}

type CardTitleProps = {
  as?: "h2" | "h3";
  className?: string;
  children: ReactNode;
};

export function CardTitle({ as: Heading = "h3", className, children }: CardTitleProps) {
  return (
    <Heading
      className={joinClassNames("font-serif text-h3 font-semibold text-foreground", className)}
    >
      {children}
    </Heading>
  );
}

export function CardDescription({ className, children }: CardProps) {
  return <p className={joinClassNames("text-body text-muted", className)}>{children}</p>;
}

export function CardContent({ className, children }: CardProps) {
  return <div className={joinClassNames("p-5 pt-4", className)}>{children}</div>;
}

export function CardFooter({ className, children }: CardProps) {
  return (
    <div className={joinClassNames("flex flex-wrap items-center gap-3 p-5 pt-0", className)}>
      {children}
    </div>
  );
}
