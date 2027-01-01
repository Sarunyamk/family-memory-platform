"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { EXPORTS_CONTENT } from "../constants/exports-content";
import { useExportCreate } from "../hooks/use-export-create";
import type { MyExportView } from "../types";

export function ExportCreateCard({
  hasActiveExport,
  onCreate,
}: {
  hasActiveExport: boolean;
  onCreate: () => Promise<ApiEnvelope<MyExportView>>;
}) {
  const create = useExportCreate({ onCreate });
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [create.successMessage]);

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{EXPORTS_CONTENT.createCardTitle}</CardTitle>
        <CardDescription>{EXPORTS_CONTENT.createCardDescription}</CardDescription>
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
            <p className="font-semibold">{EXPORTS_CONTENT.createErrorTitle}</p>
            <p>{create.errorMessage}</p>
          </div>
        ) : null}
        {hasActiveExport ? (
          <p className="rounded-lg border border-border bg-background/60 px-3 py-2.5 text-meta text-ink-2">
            {EXPORTS_CONTENT.activeNotice}
          </p>
        ) : (
          <>
            <p className="text-meta text-muted">{EXPORTS_CONTENT.formNotice}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                disabled={create.pending}
                onClick={() => {
                  void create.create();
                }}
              >
                {create.pending
                  ? EXPORTS_CONTENT.createPendingLabel
                  : EXPORTS_CONTENT.createButtonLabel}
              </Button>
            </div>
          </>
        )}
        <p className="text-meta text-muted">{EXPORTS_CONTENT.downloadReminder}</p>
      </CardContent>
    </Card>
  );
}
