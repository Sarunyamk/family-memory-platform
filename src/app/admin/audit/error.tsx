"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_AUDIT_CONTENT } from "@/features/audit/constants/audit-content";

export default function AdminAuditError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-dvh px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle as="h2">{ADMIN_AUDIT_CONTENT.loadErrorTitle}</CardTitle>
            <CardDescription>{ADMIN_AUDIT_CONTENT.loadErrorDescription}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button type="button" onClick={reset}>
              {ADMIN_AUDIT_CONTENT.loadErrorRetryLabel}
            </Button>
            <ButtonLink href="/account" variant="secondary">
              {ADMIN_AUDIT_CONTENT.backToAccountLabel}
            </ButtonLink>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
