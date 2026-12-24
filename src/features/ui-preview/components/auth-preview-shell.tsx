import type { ReactNode } from "react";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
import { ButtonLink } from "@/components/ui/button-link";
import { AuthPreviewNav } from "./auth-preview-nav";

export type AuthPreviewShellProps = {
  title: string;
  description: string;
  activeHref: string;
  children: ReactNode;
};

export function AuthPreviewShell({
  title,
  description,
  activeHref,
  children,
}: AuthPreviewShellProps) {
  return (
    <AuthScreenLayout
      title={title}
      description={description}
      topAction={
        <ButtonLink href="/preview/ui" variant="secondary">
          กลับหน้า preview
        </ButtonLink>
      }
    >
      <div className="flex flex-col gap-5">
        <AuthPreviewNav activeHref={activeHref} />
        {children}
      </div>
    </AuthScreenLayout>
  );
}
