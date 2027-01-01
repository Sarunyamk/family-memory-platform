"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";
import { useFamilyExportCreate } from "../hooks/use-family-export-create";
import type { FamilyExportView } from "../types";

export function FamilyExportCreateCard({
  hasActiveExport,
  onCreate,
}: {
  hasActiveExport: boolean;
  onCreate: () => Promise<ApiEnvelope<FamilyExportView>>;
}) {
  const create = useFamilyExportCreate({ onCreate });
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [create.successMessage]);

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{FAMILY_EXPORTS_CONTENT.createCardTitle}</CardTitle>
        <CardDescription>{FAMILY_EXPORTS_CONTENT.createCardDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {create.successMessage ? (
          <p
            ref={successRef}
            role="status"
            tabIndex={-1}
            className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {create.successMessage}
          </p>
        ) : null}
        {create.errorMessage ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
          >
            <p className="font-semibold">{FAMILY_EXPORTS_CONTENT.createErrorTitle}</p>
            <p>{create.errorMessage}</p>
          </div>
        ) : null}
        {hasActiveExport ? (
          <p className="rounded-lg border border-border bg-background/60 px-3 py-2.5 text-meta text-ink-2">
            {FAMILY_EXPORTS_CONTENT.activeNotice}
          </p>
        ) : (
          <>
            <p className="text-meta text-muted">{FAMILY_EXPORTS_CONTENT.formNotice}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                disabled={create.pending}
                onClick={() => {
                  void create.create();
                }}
              >
                {create.pending
                  ? FAMILY_EXPORTS_CONTENT.createPendingLabel
                  : FAMILY_EXPORTS_CONTENT.createButtonLabel}
              </Button>
            </div>
          </>
        )}
        <p className="text-meta text-muted">{FAMILY_EXPORTS_CONTENT.downloadReminder}</p>
      </CardContent>
    </Card>
  );
}
